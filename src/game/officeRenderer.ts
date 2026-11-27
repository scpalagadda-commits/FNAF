import { drawAnimatronic } from './animatronics';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './constants';
import {
  getBrushedSteelPattern,
  getHalfResNoiseCanvas,
  getVignetteCanvas,
  getWallGrimePattern,
  getWoodGrainPattern,
} from './textures';
import {
  AnimatronicId,
  CameraId,
  DisplaySettings,
  GameSnapshot,
  LocationNode,
  RareEventType,
} from './types';

export const OFFICE_MAX_PAN_PX = 280;

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

const DUST_MOTES: DustMote[] = Array.from({ length: 36 }, (_, i) => ({
  x: 410 + ((i * 79) % 620),
  y: 165 + ((i * 137) % 410),
  r: 1 + (i % 3) * 0.65,
  vx: ((i % 5) - 2) * 3.0,
  vy: -4 - (i % 4) * 2.2,
  alpha: 0.22 + (i % 5) * 0.1,
}));

const HX = 385;
const HY = 152;
const HW = 670;
const HH = 468;
const HALL_FLOOR_TOP_Y = HY + HH - 108;
const HALL_FLOOR_BOT_Y = HY + HH;

// Cached offscreen layers (built once lazily, zero per-frame static geometry cost)
let cachedHallwayBg: HTMLCanvasElement | null = null;
let cachedOfficeRoom: HTMLCanvasElement | null = null;
let cachedDeskStatic: HTMLCanvasElement | null = null;
let cachedFanCage: HTMLCanvasElement | null = null;
let actorScratch: HTMLCanvasElement | null = null;
let actorScratchCtx: CanvasRenderingContext2D | null = null;

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function getHallwayCoords(loc: LocationNode): { y: number; scale: number; alpha: number } | null {
  if (loc === CameraId.CAM_07) return { y: 372, scale: 0.42, alpha: 0.25 };
  if (loc === 'HALLWAY_FAR') return { y: 405, scale: 0.74, alpha: 1.0 };
  if (loc === 'HALLWAY_NEAR') return { y: 440, scale: 1.16, alpha: 1.0 };
  return null;
}

function getActorScratch(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
  if (!actorScratch) {
    actorScratch = document.createElement('canvas');
    actorScratch.width = 320;
    actorScratch.height = 420;
    actorScratchCtx = actorScratch.getContext('2d');
  }
  return { canvas: actorScratch, ctx: actorScratchCtx };
}

function getHallwayBgCanvas(): HTMLCanvasElement {
  if (cachedHallwayBg) return cachedHallwayBg;
  const c = document.createElement('canvas');
  c.width = HW;
  c.height = HH;
  const g = c.getContext('2d');
  if (g) {
    g.save();
    g.translate(-HX, -HY);

    // Deep darkness inside hallway
    g.fillStyle = '#030305';
    g.fillRect(HX, HY, HW, HH);

    const floorTopY = HALL_FLOOR_TOP_Y;
    const floorBotY = HALL_FLOOR_BOT_Y;

    // Receding hallway side walls
    g.fillStyle = '#0d0e13';
    g.beginPath();
    g.moveTo(HX, HY);
    g.lineTo(HX + 205, HY + 135);
    g.lineTo(HX + 205, floorTopY);
    g.lineTo(HX, floorBotY);
    g.closePath();
    g.fill();

    g.beginPath();
    g.moveTo(HX + HW, HY);
    g.lineTo(HX + HW - 205, HY + 135);
    g.lineTo(HX + HW - 205, floorTopY);
    g.lineTo(HX + HW, floorBotY);
    g.closePath();
    g.fill();

    const grime = getWallGrimePattern(g);
    if (grime) {
      g.fillStyle = grime;
      g.fillRect(HX, HY, HW, HH);
    }

    // Glossy black-and-white checkered floor receding into hallway
    const rows = 8;
    const cols = 12;
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows;
      const t1 = (r + 1) / rows;
      const y0 = floorTopY + (floorBotY - floorTopY) * (t0 * t0 * 0.45 + t0 * 0.55);
      const y1 = floorTopY + (floorBotY - floorTopY) * (t1 * t1 * 0.45 + t1 * 0.55);
      const left0 = HX + 205 * (1 - t0);
      const right0 = HX + HW - 205 * (1 - t0);
      const left1 = HX + 205 * (1 - t1);
      const right1 = HX + HW - 205 * (1 - t1);

      for (let col = 0; col < cols; col++) {
        const c0 = col / cols;
        const c1 = (col + 1) / cols;
        g.fillStyle = (r + col) % 2 === 0 ? '#27292e' : '#08090b';
        g.beginPath();
        g.moveTo(left0 + (right0 - left0) * c0, y0);
        g.lineTo(left0 + (right0 - left0) * c1, y0);
        g.lineTo(left1 + (right1 - left1) * c1, y1);
        g.lineTo(left1 + (right1 - left1) * c0, y1);
        g.closePath();
        g.fill();
      }
    }

    // Distant ambient glow at far end of hallway
    const farGlow = g.createRadialGradient(720, 390, 12, 720, 390, 185);
    farGlow.addColorStop(0, 'rgba(62, 66, 72, 0.22)');
    farGlow.addColorStop(1, 'rgba(3, 3, 5, 0)');
    g.fillStyle = farGlow;
    g.fillRect(HX + 160, HY + 110, HW - 320, HH - 130);

    g.restore();
  }
  cachedHallwayBg = c;
  return c;
}

function getOfficeRoomCanvas(): HTMLCanvasElement {
  if (cachedOfficeRoom) return cachedOfficeRoom;
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const c = document.createElement('canvas');
  c.width = W + 680; // covers x = -340 to W + 340
  c.height = H;
  const g = c.getContext('2d');
  if (g) {
    g.save();
    g.translate(340, 0);

    // Dark side walls behind CRT racks and top frieze
    g.fillStyle = '#030305';
    g.fillRect(-340, 0, W + 680, 625);

    for (let x = -340; x < W + 340; x += 28) {
      g.fillStyle = Math.floor((x + 400) / 28) % 2 === 0 ? '#0c0d11' : '#14151c';
      g.fillRect(x, 0, 28, 130);
    }

    g.fillStyle = '#0c0d11';
    g.fillRect(-340, 130, 455, 510);
    g.fillRect(1325, 130, 455, 510);

    const grime = getWallGrimePattern(g);
    if (grime) {
      g.fillStyle = grime;
      g.fillRect(-340, 0, W + 680, 640);
    }

    // Cut out hallway doorway aperture so dynamic hallway layer shows cleanly behind it
    g.clearRect(HX, HY, HW, HH);

    // Checkered office floor in foreground
    const floorY = 620;
    for (let r = 0; r < 5; r++) {
      const y0 = floorY + r * 38;
      const h = 38;
      for (let col = -8; col < 46; col++) {
        const skew = (r - 2) * 10;
        g.fillStyle = (r + col) % 2 === 0 ? '#a89f96' : '#09090c';
        g.beginPath();
        g.moveTo(col * 52 + skew, y0);
        g.lineTo((col + 1) * 52 + skew, y0);
        g.lineTo((col + 1) * 52 + skew - 14, y0 + h);
        g.lineTo(col * 52 + skew - 14, y0 + h);
        g.closePath();
        g.fill();
      }
    }
    const floorShade = g.createLinearGradient(0, floorY, 0, H);
    floorShade.addColorStop(0, 'rgba(0,0,0,0.48)');
    floorShade.addColorStop(1, 'rgba(0,0,0,0.9)');
    g.fillStyle = floorShade;
    g.fillRect(-340, floorY, W + 680, H - floorY);

    // Heavy Riveted Steel Doorframe with brushed steel texture
    g.fillStyle = '#1b1e26';
    g.fillRect(HX - 24, HY - 22, 24, HH + 22);
    g.fillRect(HX + HW, HY - 22, 24, HH + 22);
    g.fillRect(HX - 24, HY - 22, HW + 48, 24);

    const steel = getBrushedSteelPattern(g);
    if (steel) {
      g.fillStyle = steel;
      g.fillRect(HX - 24, HY - 22, 24, HH + 22);
      g.fillRect(HX + HW, HY - 22, 24, HH + 22);
      g.fillRect(HX - 24, HY - 22, HW + 48, 24);
    }

    g.fillStyle = '#090a0e';
    for (let rx = HX - 12; rx <= HX + HW + 12; rx += 32) {
      g.beginPath();
      g.arc(rx, HY - 10, 3.8, 0, Math.PI * 2);
      g.fill();
    }
    for (let ry = HY + 16; ry <= HY + HH - 10; ry += 32) {
      g.beginPath();
      g.arc(HX - 12, ry, 3.8, 0, Math.PI * 2);
      g.arc(HX + HW + 12, ry, 3.8, 0, Math.PI * 2);
      g.fill();
    }

    drawOfficeDecorations(g);
    g.restore();
  }
  cachedOfficeRoom = c;
  return c;
}

function getDeskStaticCanvas(): HTMLCanvasElement {
  if (cachedDeskStatic) return cachedDeskStatic;
  const c = document.createElement('canvas');
  c.width = 1060;
  c.height = 240;
  const g = c.getContext('2d');
  if (g) {
    g.save();
    g.translate(-450, -570);

    const deskGrad = g.createLinearGradient(520, 635, 1380, 760);
    deskGrad.addColorStop(0, '#5e402a');
    deskGrad.addColorStop(0.55, '#3b2719');
    deskGrad.addColorStop(1, '#18100b');
    g.fillStyle = deskGrad;
    g.beginPath();
    g.moveTo(540, 632);
    g.lineTo(1460, 632);
    g.lineTo(1480, 745);
    g.lineTo(460, 745);
    g.closePath();
    g.fill();

    const wood = getWoodGrainPattern(g);
    if (wood) {
      g.save();
      g.clip();
      g.fillStyle = wood;
      g.fillRect(460, 632, 1020, 113);
      g.restore();
    }

    g.fillStyle = '#0c0806';
    g.fillRect(460, 745, 1020, 65);
    g.strokeStyle = '#6b4a33';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(460, 745);
    g.lineTo(1480, 745);
    g.stroke();

    const drawDeskSheet = (x: number, y: number, w: number, h: number, rot: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.fillStyle = 'rgba(0, 0, 0, 0.35)';
      g.fillRect(-w / 2 + 4, -h / 2 + 4, w, h);
      g.fillStyle = '#cbd5e1';
      g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#64748b';
      for (let r = -h / 2 + 10; r < h / 2 - 8; r += 8) {
        g.fillRect(-w / 2 + 12, r, w - 24, 2);
      }
      g.restore();
    };
    drawDeskSheet(640, 682, 175, 58, -0.08);
    drawDeskSheet(805, 675, 160, 52, 0.04);
    drawDeskSheet(1090, 695, 190, 56, 0.14);

    const drawPaperBall = (cx: number, cy: number, r: number) => {
      g.save();
      g.fillStyle = 'rgba(0, 0, 0, 0.45)';
      g.beginPath();
      g.ellipse(cx + 4, cy + r * 0.78, r * 1.1, r * 0.45, 0, 0, Math.PI * 2);
      g.fill();

      const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 2, cx, cy, r);
      grad.addColorStop(0, '#e2e8f0');
      grad.addColorStop(0.55, '#94a3b8');
      grad.addColorStop(1, '#334155');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    drawPaperBall(792, 628, 22);
    drawPaperBall(864, 640, 25);
    drawPaperBall(1205, 684, 21);

    // Fan base shadow & stand
    const fx = 1055;
    const fy = 515;
    g.fillStyle = 'rgba(0, 0, 0, 0.55)';
    g.beginPath();
    g.ellipse(fx + 10, 682, 74, 20, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#09090b';
    g.beginPath();
    g.ellipse(fx, 676, 62, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(fx - 12, fy + 95, 24, 85);

    // Blue-and-white striped paper cup with cast shadow
    const cx = 1352;
    const cy = 635;
    g.fillStyle = 'rgba(0, 0, 0, 0.48)';
    g.beginPath();
    g.ellipse(cx + 8, cy + 94, 28, 9, 0, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.beginPath();
    g.moveTo(cx - 26, cy);
    g.lineTo(cx + 26, cy);
    g.lineTo(cx + 18, cy + 92);
    g.lineTo(cx - 18, cy + 92);
    g.closePath();
    g.clip();
    g.fillStyle = '#cbd5e1';
    g.fillRect(cx - 30, cy, 60, 96);
    g.fillStyle = '#2563eb';
    for (let sy = -20; sy < 110; sy += 24) {
      g.beginPath();
      g.moveTo(cx - 30, cy + sy);
      g.lineTo(cx + 30, cy + sy + 18);
      g.lineTo(cx + 30, cy + sy + 30);
      g.lineTo(cx - 30, cy + sy + 12);
      g.closePath();
      g.fill();
    }
    const cupShade = g.createLinearGradient(cx - 26, cy, cx + 26, cy);
    cupShade.addColorStop(0, 'rgba(0,0,0,0.35)');
    cupShade.addColorStop(0.35, 'rgba(255,255,255,0.12)');
    cupShade.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = cupShade;
    g.fillRect(cx - 28, cy, 56, 96);
    g.restore();

    g.fillStyle = '#e2e8f0';
    g.beginPath();
    g.ellipse(cx, cy, 27, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3b82f6';
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 4, cy - 30);
    g.lineTo(cx + 26, cy - 22);
    g.stroke();

    g.restore();
  }
  cachedDeskStatic = c;
  return c;
}

function getFanCageCanvas(): HTMLCanvasElement {
  if (cachedFanCage) return cachedFanCage;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    const cx = 128;
    const cy = 128;
    g.strokeStyle = '#27272a';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, cy, 118, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    for (const r of [90, 64, 40]) {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118);
      g.stroke();
    }
    g.fillStyle = '#0f0f13';
    g.beginPath();
    g.arc(cx, cy, 26, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#52525b';
    g.lineWidth = 1.5;
    g.stroke();
  }
  cachedFanCage = c;
  return c;
}

export function renderOffice(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  display: DisplaySettings,
  timeSec: number,
  isMenuBackground = false
): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;

  ctx.save();
  ctx.fillStyle = '#030305';
  ctx.fillRect(0, 0, W, H);

  const panPx = isMenuBackground
    ? Math.sin(timeSec * 0.22) * 40
    : snapshot.panOffset * OFFICE_MAX_PAN_PX;

  ctx.save();
  ctx.translate(-panPx, 0);

  const rawFlicker =
    Math.sin(timeSec * 29) > 0.96 || Math.sin(timeSec * 11.7) > 0.985 ? 0.86 : 1.0;
  const lampFlicker = display.reducedFlashing ? 0.97 : rawFlicker;

  let blackoutDarkness = 0;
  if (snapshot.officeBlackout) {
    const strobe = display.reducedFlashing
      ? 0.58
      : Math.sin(timeSec * 38) > 0
      ? 0.82
      : 0.32;
    blackoutDarkness = strobe;
  }

  // 1. Dynamic Central Front Hallway (cached static corridor + moving animatronics + flashlight)
  drawFrontHallway(ctx, snapshot, display, timeSec, isMenuBackground);

  // 2. Cached Office Walls, Stripes, Floor, Doorframe, CRT Monitors, Memos, Garlands
  ctx.drawImage(getOfficeRoomCanvas(), -340, 0);

  // 3. Dynamic Red Dome Ceiling Lamp glow
  drawCeilingLamp(ctx, lampFlicker);

  // 4. Panoramic Left & Right Ventilation Shafts
  drawVentilationShafts(ctx, snapshot, timeSec);

  // 5. Mangle hanging from ceiling
  if (snapshot.mangleInCeiling) {
    const mangle = snapshot.enemies[AnimatronicId.MANGLE];
    const dropOffset = (1 - smoothstep(Math.min(1, mangle.reactionTimer * 1.4))) * -45;
    drawAnimatronic(ctx, AnimatronicId.MANGLE, {
      x: 1120,
      y: 165 + dropOffset,
      scale: 1.08,
      pose: 'ceiling',
      nightEyes: true,
      time: timeSec,
      walkPhase: mangle.walkPhase,
      isMoving: true,
    });
  }

  // 6. Balloon Boy inside the office
  if (snapshot.balloonBoyInOffice) {
    const bb = snapshot.enemies[AnimatronicId.BALLOON_BOY];
    drawAnimatronic(ctx, AnimatronicId.BALLOON_BOY, {
      x: 345,
      y: 525,
      scale: 1.32,
      pose: 'office',
      nightEyes: false,
      time: timeSec,
      walkPhase: bb.walkPhase,
    });
  }

  // 7. Rare Golden Freddy or Shadow Bonnie slumped in office
  if (snapshot.rareEvent === RareEventType.GOLDEN_FREDDY_OFFICE) {
    drawAnimatronic(ctx, AnimatronicId.GOLDEN_FREDDY, {
      x: 425,
      y: 525,
      scale: 1.45,
      pose: 'office',
      time: timeSec,
    });
  } else if (snapshot.rareEvent === RareEventType.SHADOW_BONNIE) {
    drawAnimatronic(ctx, AnimatronicId.TOY_BONNIE, {
      x: 245,
      y: 495,
      scale: 1.5,
      pose: 'office',
      silhouetteOnly: true,
      alpha: 0.92,
      time: timeSec,
    });
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(225, 370, 5, 0, Math.PI * 2);
    ctx.arc(265, 370, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(234, 402, 22, 6);
  }

  // 8. Office Blackout Looming Threat
  if (snapshot.officeBlackout) {
    const bo = snapshot.officeBlackout;
    const enemy = snapshot.enemies[bo.animatronicId];
    const entryT = smoothstep(Math.min(1, bo.timer / 0.42));
    const exitT = bo.stareComplete
      ? smoothstep(Math.max(0, (bo.timer - (bo.maxTime + 1.4)) / 0.45))
      : 0;
    const scale = 1.4 + entryT * 0.68 - exitT * 0.55;
    const posY = 425 + entryT * 42 - exitT * 30;
    const alpha = Math.max(0.15, 0.96 - exitT * 0.75);

    drawAnimatronic(ctx, bo.animatronicId, {
      x: 720,
      y: posY,
      scale,
      pose: 'office',
      nightEyes: true,
      time: timeSec,
      walkPhase: enemy.walkPhase,
      isMoving: entryT < 1 || exitT > 0,
      alpha,
    });
  }

  // 9. Foreground Desk (cached desk/papers/cup + spinning fan + music box)
  drawCentralDesk(ctx, snapshot, timeSec);

  // 10. Blackout scrim
  if (blackoutDarkness > 0) {
    ctx.fillStyle = `rgba(2, 2, 4, ${blackoutDarkness})`;
    ctx.fillRect(-400, 0, W + 800, H);
    if (snapshot.officeBlackout) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(686, 265, 4, 0, Math.PI * 2);
      ctx.arc(754, 265, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore(); // end pan translate

  // 11. Single-draw-call film grain across office (skipped in performanceMode)
  if (!display.performanceMode) {
    const noise = getHalfResNoiseCanvas();
    const ox = Math.floor((timeSec * 90) % 64);
    const oy = Math.floor((timeSec * 70) % 64);
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.drawImage(noise, ox, oy, 720, 405, 0, 0, W, H);
    ctx.restore();
  }

  // 12. Brightness scrim + Single-draw-call cached vignette
  const darkOverlayAlpha = Math.max(0, Math.min(0.6, 1.0 - display.brightness * 0.72));
  if (darkOverlayAlpha > 0) {
    ctx.fillStyle = `rgba(2, 2, 5, ${darkOverlayAlpha * 0.4})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(getVignetteCanvas(), 0, 0, W, H);

  // 13. Freddy-style Disguise Mask Overlay
  if (snapshot.disguiseTransition > 0.01 && !isMenuBackground) {
    drawFreddyMaskOverlay(ctx, snapshot.disguiseTransition, timeSec);
  }

  // 14. Jumpscare Overlay
  if (snapshot.jumpscareAttacker && snapshot.jumpscareTimer > 0) {
    drawJumpscare(
      ctx,
      snapshot.jumpscareAttacker,
      snapshot.jumpscareTimer,
      display.reducedFlashing,
      timeSec
    );
  }

  ctx.restore();
}

function drawFrontHallway(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  display: DisplaySettings,
  timeSec: number,
  isMenuBackground: boolean
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(HX, HY, HW, HH);
  ctx.clip();

  // Single blit for walls, grime, 96 floor tiles, and distant glow
  ctx.drawImage(getHallwayBgCanvas(), HX, HY);

  const flashOn = snapshot.flashlightOn && !snapshot.flashlightDisabledByBB;

  const drawWithFloorReflection = (
    id: AnimatronicId,
    ax: number,
    ay: number,
    scale: number,
    pose: 'hall_far' | 'hall_near',
    silhouette: boolean,
    alpha: number,
    walkPhase: number,
    isMoving: boolean
  ) => {
    if (flashOn) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.beginPath();
      ctx.ellipse(ax, ay + 114 * scale, 48 * scale, 16 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Render animatronic ONCE to scratch buffer, then blit flipped reflection + upright
      const { canvas: buf, ctx: bctx } = getActorScratch();
      if (bctx) {
        bctx.clearRect(0, 0, buf.width, buf.height);
        drawAnimatronic(bctx, id, {
          x: 160,
          y: 200,
          scale: 1,
          pose,
          silhouetteOnly: silhouette,
          alpha: 1,
          time: timeSec,
          walkPhase,
          isMoving,
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(HX, HALL_FLOOR_TOP_Y, HW, HALL_FLOOR_BOT_Y - HALL_FLOOR_TOP_Y);
        ctx.clip();
        ctx.globalAlpha = alpha * 0.25;
        ctx.translate(ax, ay + 230 * scale);
        ctx.scale(scale, -scale * 0.85);
        ctx.drawImage(buf, -160, -200);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(ax, ay);
        ctx.scale(scale, scale);
        ctx.drawImage(buf, -160, -200);
        ctx.restore();
        return;
      }
    }

    // Without flashlight, reflection is negligible — draw upright silhouette directly
    drawAnimatronic(ctx, id, {
      x: ax,
      y: ay,
      scale,
      pose,
      silhouetteOnly: silhouette,
      alpha,
      time: timeSec,
      walkPhase,
      isMoving,
    });
  };

  if (isMenuBackground) {
    drawWithFloorReflection(
      AnimatronicId.WITHERED_FREDDY,
      720,
      405,
      0.78,
      'hall_far',
      Math.sin(timeSec * 3.1) < 0.7,
      0.52,
      timeSec * 1.4,
      false
    );
  } else {
    const hallActors = Object.values(snapshot.enemies).filter(
      (e) =>
        e.active &&
        (e.location === 'HALLWAY_FAR' ||
          e.location === 'HALLWAY_NEAR' ||
          (e.moveTransition < 1 &&
            (e.prevLocation === 'HALLWAY_FAR' || e.prevLocation === 'HALLWAY_NEAR')))
    );

    hallActors.forEach((e, idx) => {
      const fromCoords = getHallwayCoords(e.prevLocation) ?? { y: 372, scale: 0.42, alpha: 0.2 };
      const toCoords = getHallwayCoords(e.location) ?? { y: 372, scale: 0.42, alpha: 0.15 };
      const t = smoothstep(e.moveTransition);
      const isMoving = e.moveTransition < 1;

      const curY = fromCoords.y + (toCoords.y - fromCoords.y) * t;
      const curScale = fromCoords.scale + (toCoords.scale - fromCoords.scale) * t;
      const curAlpha = fromCoords.alpha + (toCoords.alpha - fromCoords.alpha) * t;
      const swayX = isMoving ? Math.sin(e.walkPhase) * 9 : 0;
      const spreadX = (idx - (hallActors.length - 1) / 2) * 62;
      const pose = curScale > 0.92 ? 'hall_near' : 'hall_far';

      drawWithFloorReflection(
        e.id,
        720 + spreadX + swayX,
        curY,
        curScale,
        pose,
        !flashOn,
        (flashOn ? 0.98 : 0.32) * curAlpha,
        e.walkPhase,
        isMoving
      );
    });

    if (snapshot.rareEvent === RareEventType.GOLDEN_FREDDY_HALL) {
      drawWithFloorReflection(
        AnimatronicId.GOLDEN_FREDDY,
        720,
        435,
        1.18,
        'hall_near',
        !flashOn,
        flashOn ? 0.95 : 0.22,
        timeSec * 1.2,
        false
      );
    }
  }

  // Soft circular flashlight beam illumination
  if (flashOn) {
    const beamJitter = display.reducedFlashing ? 1 : 0.94 + Math.sin(timeSec * 42) * 0.03;
    const beam = ctx.createRadialGradient(720, 385, 25, 720, 385, 260);
    beam.addColorStop(0, `rgba(255, 249, 224, ${0.38 * beamJitter})`);
    beam.addColorStop(0.55, `rgba(215, 220, 200, ${0.17 * beamJitter})`);
    beam.addColorStop(0.88, `rgba(120, 128, 120, ${0.04 * beamJitter})`);
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(HX, HY, HW, HH);

    DUST_MOTES.forEach((m) => {
      const mx = ((m.x + timeSec * m.vx - HX) % HW + HW) % HW + HX;
      const my = ((m.y + timeSec * m.vy - HY) % HH + HH) % HH + HY;
      const dist = Math.hypot(mx - 720, my - 385);
      if (dist < 225) {
        const fade = 1 - dist / 225;
        ctx.fillStyle = `rgba(255, 248, 220, ${m.alpha * fade})`;
        ctx.fillRect(mx - m.r, my - m.r, m.r * 2, m.r * 2);
      }
    });
  } else {
    ctx.fillStyle = 'rgba(2, 2, 4, 0.78)';
    ctx.fillRect(HX, HY, HW, HH);
  }

  const sheen = ctx.createLinearGradient(0, HALL_FLOOR_TOP_Y, 0, HALL_FLOOR_BOT_Y);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(1, flashOn ? 'rgba(220, 210, 175, 0.09)' : 'rgba(255,255,255,0.02)');
  ctx.fillStyle = sheen;
  ctx.fillRect(HX, HALL_FLOOR_TOP_Y, HW, HALL_FLOOR_BOT_Y - HALL_FLOOR_TOP_Y);

  ctx.restore();
}

function drawCeilingLamp(ctx: CanvasRenderingContext2D, flicker: number): void {
  const lampX = 720;
  const lampY = 58;
  const warmGlow = ctx.createRadialGradient(lampX, lampY + 28, 12, lampX, lampY + 70, 340);
  warmGlow.addColorStop(0, `rgba(255, 225, 160, ${0.36 * flicker})`);
  warmGlow.addColorStop(0.35, `rgba(185, 38, 28, ${0.22 * flicker})`);
  warmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(360, 0, 720, 340);

  ctx.fillStyle = '#09090b';
  ctx.fillRect(lampX - 18, 0, 36, 36);
  ctx.fillStyle = 'rgba(135, 22, 18, 0.88)';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 12, 132, 44, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(65, 10, 10, 0.9)';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 12, 132, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 250, 232, ${0.95 * flicker})`;
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 16, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawOfficeDecorations(ctx: CanvasRenderingContext2D): void {
  const drawWarningTriangle = (cx: number, cy: number, rot: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(58, 44);
    ctx.lineTo(-58, 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(38, 32);
    ctx.lineTo(-38, 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.fillRect(-4, -15, 8, 28);
    ctx.beginPath();
    ctx.arc(0, 22, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawWarningTriangle(505, 82, -0.04);
  drawWarningTriangle(935, 82, 0.04);

  const starColors = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#d946ef'];
  const drawStarStrand = (x1: number, y1: number, x2: number, y2: number, count: number) => {
    ctx.strokeStyle = 'rgba(180, 180, 190, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 14;
      ctx.fillStyle = starColors[i % starColors.length];
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawStarStrand(380, 16, 610, 68, 9);
  drawStarStrand(830, 68, 1080, 14, 9);

  [45, 78, 128, 1295, 1345, 1395].forEach((sx, idx) => {
    const len = 110 + (idx % 3) * 45;
    ctx.strokeStyle = 'rgba(200, 200, 210, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, len);
    ctx.stroke();
    for (let y = 26; y < len; y += 34) {
      ctx.fillStyle = starColors[(idx + y) % starColors.length];
      ctx.beginPath();
      ctx.arc(sx, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.fillStyle = '#332d25';
  ctx.fillRect(145, 220, 216, 150);
  ctx.fillStyle = '#9ca3af';
  ctx.globalAlpha = 0.55;
  ctx.fillRect(255, 232, 82, 76);
  ctx.fillRect(190, 265, 60, 58);
  ctx.globalAlpha = 1;

  const drawCRT = (x: number, y: number, w: number, h: number) => {
    const bezel = ctx.createLinearGradient(x, y, x, y + h);
    bezel.addColorStop(0, '#27272a');
    bezel.addColorStop(1, '#121216');
    ctx.fillStyle = bezel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const glass = ctx.createRadialGradient(
      x + w * 0.35,
      y + h * 0.35,
      8,
      x + w * 0.4,
      y + h * 0.5,
      w * 0.7
    );
    glass.addColorStop(0, '#18181f');
    glass.addColorStop(1, '#050507');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 12, w - 38, h - 24, 8);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x + 18, y + 18, w - 58, 10);
    ctx.fillStyle = '#52525b';
    ctx.beginPath();
    ctx.arc(x + w - 14, y + 24, 5, 0, Math.PI * 2);
    ctx.arc(x + w - 14, y + 42, 4, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCRT(175, 360, 175, 105);
  drawCRT(160, 468, 195, 145);

  ctx.fillStyle = '#363026';
  ctx.fillRect(1080, 210, 255, 170);
  ctx.fillStyle = '#a1a1aa';
  ctx.globalAlpha = 0.58;
  ctx.fillRect(1095, 230, 80, 90);
  ctx.fillRect(1188, 218, 86, 78);
  ctx.fillRect(1268, 255, 66, 74);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1140, 120);
  ctx.quadraticCurveTo(1165, 260, 1135, 390);
  ctx.moveTo(1215, 110);
  ctx.quadraticCurveTo(1185, 250, 1235, 405);
  ctx.moveTo(1285, 125);
  ctx.quadraticCurveTo(1320, 270, 1290, 415);
  ctx.stroke();

  drawCRT(1290, 355, 180, 108);
  drawCRT(1250, 465, 195, 145);
}

function drawVentilationShafts(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeSec: number
): void {
  const enemies = Object.values(snapshot.enemies);

  const leftVentEnemy = enemies.find(
    (e) =>
      e.active &&
      (e.location === 'LEFT_VENT_BLIND' ||
        (e.moveTransition < 1 && e.prevLocation === 'LEFT_VENT_BLIND'))
  );
  const rightVentEnemy = enemies.find(
    (e) =>
      e.active &&
      (e.location === 'RIGHT_VENT_BLIND' ||
        (e.moveTransition < 1 && e.prevLocation === 'RIGHT_VENT_BLIND'))
  );

  // --- LEFT VENT ---
  const lx = -235;
  const ly = 385;
  const lw = 195;
  const lh = 190;

  ctx.save();
  ctx.beginPath();
  ctx.rect(lx, ly, lw, lh);
  ctx.clip();
  ctx.fillStyle = snapshot.leftVentLightOn ? '#272c38' : '#050608';
  ctx.fillRect(lx, ly, lw, lh);

  if (snapshot.leftVentLightOn) {
    const lGlow = ctx.createRadialGradient(
      lx + lw / 2,
      ly + lh / 2,
      15,
      lx + lw / 2,
      ly + lh / 2,
      135
    );
    lGlow.addColorStop(0, 'rgba(235, 240, 255, 0.42)');
    lGlow.addColorStop(1, 'rgba(15, 20, 30, 0)');
    ctx.fillStyle = lGlow;
    ctx.fillRect(lx, ly, lw, lh);

    ctx.strokeStyle = 'rgba(100, 115, 140, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx + 24, ly + 22, lw - 48, lh - 44);
    ctx.strokeRect(lx + 48, ly + 42, lw - 96, lh - 84);

    if (leftVentEnemy) {
      const entering = leftVentEnemy.location === 'LEFT_VENT_BLIND';
      const t = smoothstep(leftVentEnemy.moveTransition);
      const crawlProgress = entering ? t : 1 - t;
      const vScale = 0.72 + crawlProgress * 0.85;
      const crawlSway = crawlProgress < 1 ? Math.sin(leftVentEnemy.walkPhase) * 8 : 0;

      drawAnimatronic(ctx, leftVentEnemy.id, {
        x: lx + lw / 2 + crawlSway,
        y: ly + lh / 2 + 10 + (1 - crawlProgress) * 14,
        scale: vScale,
        pose: 'vent',
        nightEyes: true,
        alpha: 0.35 + crawlProgress * 0.65,
        time: timeSec,
        walkPhase: leftVentEnemy.walkPhase,
        isMoving: leftVentEnemy.moveTransition < 1,
      });
    }
  }
  ctx.restore();

  ctx.strokeStyle = snapshot.leftVentLightOn ? '#52525b' : '#232732';
  ctx.lineWidth = 12;
  ctx.strokeRect(lx, ly, lw, lh);
  ctx.fillStyle = snapshot.leftVentLightOn ? '#fef08a' : '#27272a';
  ctx.fillRect(lx + lw / 2 - 18, ly - 22, 36, 12);

  // --- RIGHT VENT ---
  const rx = 1480;
  const ry = 385;
  const rw = 195;
  const rh = 190;

  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, rw, rh);
  ctx.clip();
  ctx.fillStyle = snapshot.rightVentLightOn ? '#2a2e39' : '#050608';
  ctx.fillRect(rx, ry, rw, rh);

  if (snapshot.rightVentLightOn) {
    const rGlow = ctx.createRadialGradient(
      rx + rw / 2,
      ry + rh / 2,
      15,
      rx + rw / 2,
      ry + rh / 2,
      135
    );
    rGlow.addColorStop(0, 'rgba(235, 240, 255, 0.42)');
    rGlow.addColorStop(1, 'rgba(15, 20, 30, 0)');
    ctx.fillStyle = rGlow;
    ctx.fillRect(rx, ry, rw, rh);

    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(rx + 18, ry + 18, rw - 36, 12);
    ctx.strokeStyle = 'rgba(110, 120, 145, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 28, ry + 26, rw - 56, rh - 52);

    if (rightVentEnemy) {
      const entering = rightVentEnemy.location === 'RIGHT_VENT_BLIND';
      const t = smoothstep(rightVentEnemy.moveTransition);
      const crawlProgress = entering ? t : 1 - t;
      const vScale = 0.72 + crawlProgress * 0.85;
      const crawlSway = crawlProgress < 1 ? Math.sin(rightVentEnemy.walkPhase) * 8 : 0;

      drawAnimatronic(ctx, rightVentEnemy.id, {
        x: rx + rw / 2 + crawlSway,
        y: ry + rh / 2 + 10 + (1 - crawlProgress) * 14,
        scale: vScale,
        pose: 'vent',
        nightEyes: true,
        alpha: 0.35 + crawlProgress * 0.65,
        time: timeSec,
        walkPhase: rightVentEnemy.walkPhase,
        isMoving: rightVentEnemy.moveTransition < 1,
      });
    }
  }
  ctx.restore();

  ctx.strokeStyle = snapshot.rightVentLightOn ? '#52525b' : '#232732';
  ctx.lineWidth = 12;
  ctx.strokeRect(rx, ry, rw, rh);
  ctx.fillStyle = snapshot.rightVentLightOn ? '#fef08a' : '#27272a';
  ctx.fillRect(rx + rw / 2 - 18, ry - 22, 36, 12);
}

function drawCentralDesk(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeSec: number
): void {
  // 1. Static desk surface, papers, balls, fan pedestal, striped cup
  ctx.drawImage(getDeskStaticCanvas(), 450, 570);

  // 2. Interactive Desk Music Box
  drawDeskMusicBox(ctx, snapshot, timeSec);

  // 3. Rotating Desk Fan Blades + Cached Wire Cage
  const fx = 1055;
  const fy = 515;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(snapshot.fanAngle);
  ctx.fillStyle = 'rgba(26, 26, 32, 0.78)';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -56, 26, 52, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.drawImage(getFanCageCanvas(), fx - 128, fy - 128);
}

function drawDeskMusicBox(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeSec: number
): void {
  const bx = 505;
  const by = 588;
  const bw = 92;
  const bh = 62;
  const pct = Math.max(0, Math.min(1, snapshot.musicBoxLevel / 100));
  const isWinding = snapshot.isWindingMusicBox && !snapshot.monitorOpen;
  const isCritical = snapshot.musicBoxLevel <= 20;
  const isLow = snapshot.musicBoxLevel <= 40;

  ctx.save();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(bx + 6, by + bh - 4, bw + 4, 10);

  if (isWinding) {
    const glow = ctx.createRadialGradient(
      bx + bw / 2,
      by + bh / 2,
      10,
      bx + bw / 2,
      by + bh / 2,
      72
    );
    glow.addColorStop(0, 'rgba(52, 211, 153, 0.34)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(bx - 30, by - 30, bw + 60, bh + 60);
  }

  ctx.fillStyle = '#2e1065';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(bx + 39, by, 14, bh);
  ctx.fillRect(bx, by + 24, bw, 10);

  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(bx - 4, by - 9, bw + 8, 12);
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);

  const gx = bx + bw / 2;
  const gy = by + bh / 2 + 2;
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(gx, gy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#71717a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = isCritical ? '#ef4444' : isLow ? '#f59e0b' : '#10b981';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(gx, gy, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
  ctx.stroke();

  const crankX = bx + bw + 6;
  const crankY = by + 30;
  const crankAngle = isWinding ? timeSec * 14 : 0.45;
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(bx + bw, crankY - 3, 10, 6);
  ctx.save();
  ctx.translate(crankX + 4, crankY);
  ctx.rotate(crankAngle);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -18, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawFreddyMaskOverlay(
  ctx: CanvasRenderingContext2D,
  progress: number,
  timeSec: number
): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const breatheY = Math.sin(timeSec * 3.1) * 4;
  const dropY = (1 - progress) * -H * 0.95 + breatheY;

  ctx.save();
  ctx.translate(0, dropY);

  ctx.beginPath();
  ctx.rect(0, -40, W, H + 80);
  ctx.ellipse(470, 320, 175, 130, -0.05, 0, Math.PI * 2, true);
  ctx.ellipse(970, 320, 175, 130, 0.05, 0, Math.PI * 2, true);
  ctx.ellipse(720, 560, 220, 95, 0, 0, Math.PI * 2, true);

  const maskGrad = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 850);
  maskGrad.addColorStop(0, '#2a180d');
  maskGrad.addColorStop(1, '#090503');
  ctx.fillStyle = maskGrad;
  ctx.fill('evenodd');

  ctx.strokeStyle = '#472a17';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.ellipse(470, 320, 175, 130, -0.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(970, 320, 175, 130, 0.05, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(675, 220, 90, 240);

  ctx.restore();
}

function drawJumpscare(
  ctx: CanvasRenderingContext2D,
  attacker: AnimatronicId,
  timer: number,
  reducedFlashing: boolean,
  timeSec: number
): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;

  if (!reducedFlashing && Math.sin(timeSec * 55) > 0) {
    ctx.fillStyle = 'rgba(120, 15, 15, 0.28)';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = 'rgba(5, 5, 8, 0.72)';
    ctx.fillRect(0, 0, W, H);
  }

  const progress = Math.min(1, timer / 0.85);
  const scale = 2.6 + Math.sin(progress * Math.PI) * 0.9;
  const shakeX = reducedFlashing ? 0 : Math.sin(timeSec * 75) * 26;
  const shakeY = reducedFlashing ? 0 : Math.cos(timeSec * 64) * 20;

  drawAnimatronic(ctx, attacker, {
    x: W / 2 + shakeX,
    y: H * 0.68 + shakeY,
    scale,
    pose: 'jumpscare',
    nightEyes: true,
    time: timeSec,
    isMoving: true,
  });
}
