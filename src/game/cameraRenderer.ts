import { drawAnimatronic } from './animatronics';
import { CAMERAS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './constants';
import { getHalfResNoiseCanvas, getWallGrimePattern } from './textures';
import {
  AnimatronicId,
  CameraId,
  DisplaySettings,
  GameSnapshot,
  LocationNode,
  RareEventType,
} from './types';

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const roomCache = new Map<CameraId, HTMLCanvasElement>();
let cachedCrtOverlay: HTMLCanvasElement | null = null;

function getStaticRoomCanvas(camId: CameraId): HTMLCanvasElement {
  const existing = roomCache.get(camId);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = VIRTUAL_WIDTH + 160; // covers x = -80 to VIRTUAL_WIDTH + 80
  c.height = VIRTUAL_HEIGHT;
  const g = c.getContext('2d');
  if (g) {
    g.save();
    g.translate(80, 0);
    switch (camId) {
      case CameraId.CAM_01:
        drawPartyRoom1(g);
        break;
      case CameraId.CAM_02:
        drawPartyRoom2(g);
        break;
      case CameraId.CAM_03:
        drawPartyRoom3(g);
        break;
      case CameraId.CAM_04:
        drawPartyRoom4(g);
        break;
      case CameraId.CAM_05:
        drawVentCamStatic(g, true);
        break;
      case CameraId.CAM_06:
        drawVentCamStatic(g, false);
        break;
      case CameraId.CAM_07:
        drawMainHallCam(g);
        break;
      case CameraId.CAM_08:
        drawPartsAndServiceCam(g);
        break;
      case CameraId.CAM_09:
        drawShowStageStatic(g);
        break;
      case CameraId.CAM_10:
        drawGameAreaStatic(g);
        break;
      case CameraId.CAM_11:
        drawPrizeCornerStatic(g);
        break;
      case CameraId.CAM_12:
        drawKidsCoveCam(g);
        break;
    }
    g.restore();
  }
  roomCache.set(camId, c);
  return c;
}

function getCrtOverlayCanvas(): HTMLCanvasElement {
  if (cachedCrtOverlay) return cachedCrtOverlay;
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (g) {
    // Blue-gray night-vision tint
    g.fillStyle = 'rgba(11, 18, 25, 0.24)';
    g.fillRect(0, 0, W, H);

    // Pre-baked scanlines (zero per-frame loop!)
    g.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < H; y += 4) {
      g.fillRect(0, y, W, 1);
    }

    // Heavy CRT Corner Vignette
    const vig = g.createRadialGradient(W / 2, H / 2, 310, W / 2, H / 2, 870);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.75, 'rgba(0,0,0,0.35)');
    vig.addColorStop(1, 'rgba(0,0,0,0.88)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    // CRT Border frame
    g.strokeStyle = 'rgba(228, 228, 231, 0.34)';
    g.lineWidth = 3;
    g.strokeRect(24, 24, W - 48, H - 48);
  }
  cachedCrtOverlay = c;
  return c;
}

export function renderCameraFeed(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  display: DisplaySettings,
  timeSec: number
): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const camId = snapshot.selectedCamera;

  ctx.save();
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);

  // Smooth CCTV motorized pan sweep
  const sweep = Math.sin(timeSec * 0.42) * 30;
  ctx.save();
  ctx.translate(sweep, 0);

  // 1. Blit pre-rendered static room in ONE draw call
  ctx.drawImage(getStaticRoomCanvas(camId), -80, 0);

  // 2. Per-room lightweight dynamic overlays (only where animated props exist)
  if (camId === CameraId.CAM_05 || camId === CameraId.CAM_06) {
    ctx.fillStyle = 'rgba(200, 220, 255, 0.14)';
    for (let d = 0; d < 10; d++) {
      const dx = ((d * 137 + timeSec * 18) % (W - 300)) + 150;
      const dy = ((d * 83 + Math.sin(timeSec + d) * 20) % (H - 200)) + 100;
      ctx.fillRect(dx, dy, 2, 2);
    }
  } else if (camId === CameraId.CAM_09) {
    const flicker = 0.92 + Math.sin(timeSec * 14) * 0.04;
    [460, 720, 980].forEach((sx) => {
      const spot = ctx.createRadialGradient(sx, 100, 14, sx, 380, 280);
      spot.addColorStop(0, `rgba(255, 250, 215, ${0.26 * flicker})`);
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(sx - 260, 80, 520, 480);
    });
  } else if (camId === CameraId.CAM_10) {
    [210, 360, 510, 960, 1110].forEach((ax, i) => {
      const pulse = 0.4 + Math.sin(timeSec * 5 + i * 1.3) * 0.12;
      ctx.fillStyle =
        i % 2 === 0 ? `rgba(56, 189, 248, ${pulse})` : `rgba(250, 204, 21, ${pulse})`;
      ctx.fillRect(ax + 16, 305, 78, 60);
    });
  } else if (camId === CameraId.CAM_11) {
    drawPrizeCornerBoxAndPuppet(ctx, snapshot, timeSec);
  }

  // 3. Arriving, stationary, and departing animatronics (smooth locomotion, zero teleporting)
  const allEnemies = Object.values(snapshot.enemies).filter(
    (e) => e.id !== AnimatronicId.PUPPET
  );
  const occupants = allEnemies.filter((e) => e.location === camId);
  const departing = allEnemies.filter(
    (e) => e.prevLocation === camId && e.location !== camId && e.moveTransition < 0.72
  );

  interface CamRenderActor {
    id: AnimatronicId;
    x: number;
    y: number;
    scale: number;
    alpha: number;
    walkPhase: number;
    isMoving: boolean;
  }

  const actors: CamRenderActor[] = [];

  occupants.forEach((enemy, idx) => {
    const target = getCameraEnemyPlacement(camId, enemy.id, idx, occupants.length);
    const arriving = enemy.moveTransition < 0.995 && enemy.prevLocation !== camId;
    if (arriving) {
      const t = smoothstep(enemy.moveTransition);
      const origin = getCameraTransitionAnchor(camId, enemy.prevLocation, target, true);
      actors.push({
        id: enemy.id,
        x: lerp(origin.x, target.x, t),
        y: lerp(origin.y, target.y, t),
        scale: lerp(origin.scale, target.scale, t),
        alpha: lerp(origin.alpha, 0.96, Math.min(1, t * 1.4)),
        walkPhase: enemy.walkPhase,
        isMoving: true,
      });
    } else {
      actors.push({
        id: enemy.id,
        x: target.x,
        y: target.y,
        scale: target.scale,
        alpha: 0.96,
        walkPhase: enemy.walkPhase,
        isMoving: false,
      });
    }
  });

  departing.forEach((enemy) => {
    const start = getCameraEnemyPlacement(camId, enemy.id, 0, Math.max(1, occupants.length + 1));
    const exit = getCameraTransitionAnchor(camId, enemy.location, start, false);
    const t = smoothstep(enemy.moveTransition / 0.72);
    actors.push({
      id: enemy.id,
      x: lerp(start.x, exit.x, t),
      y: lerp(start.y, exit.y, t),
      scale: lerp(start.scale, exit.scale, t),
      alpha: lerp(0.94, exit.alpha, t),
      walkPhase: enemy.walkPhase,
      isMoving: true,
    });
  });

  actors.sort((a, b) => a.y - b.y);

  const pose =
    camId === CameraId.CAM_09
      ? 'stage'
      : camId === CameraId.CAM_05 || camId === CameraId.CAM_06
      ? 'vent'
      : 'room';

  actors.forEach((actor) => {
    if (pose !== 'vent') {
      const footY = actor.y + 128 * actor.scale;
      ctx.fillStyle = `rgba(0, 0, 0, ${0.52 * actor.alpha})`;
      ctx.beginPath();
      ctx.ellipse(actor.x, footY, 64 * actor.scale, 18 * actor.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawAnimatronic(ctx, actor.id, {
      x: actor.x,
      y: actor.y,
      scale: actor.scale,
      pose,
      nightEyes: camId !== CameraId.CAM_09,
      time: timeSec,
      walkPhase: actor.walkPhase,
      isMoving: actor.isMoving,
      alpha: actor.alpha,
    });
  });

  // Rare Shadow Freddy in Parts & Service (CAM 08)
  if (camId === CameraId.CAM_08 && snapshot.rareEvent === RareEventType.SHADOW_FREDDY) {
    drawAnimatronic(ctx, AnimatronicId.WITHERED_FREDDY, {
      x: 520,
      y: 470,
      scale: 1.35,
      pose: 'room',
      silhouetteOnly: true,
      alpha: 0.88,
      time: timeSec,
    });
  }

  // Rare Endoskeleton in Left Vent (CAM 05) or Prize Corner (CAM 11)
  if (
    (camId === CameraId.CAM_05 || camId === CameraId.CAM_11) &&
    snapshot.rareEvent === RareEventType.RARE_ENDOSKELETON
  ) {
    ctx.fillStyle = '#52525b';
    ctx.fillRect(680, 340, 42, 110);
    ctx.fillStyle = '#f4f4f5';
    ctx.beginPath();
    ctx.arc(692, 360, 5, 0, Math.PI * 2);
    ctx.arc(710, 360, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end sweep

  // 4. Single-draw-call half-res analog noise grain
  if (!display.performanceMode) {
    const noise = getHalfResNoiseCanvas();
    const ox = Math.floor((timeSec * 115) % 64);
    const oy = Math.floor((timeSec * 93) % 64);
    ctx.save();
    ctx.globalAlpha = 0.24 + snapshot.cameraStaticBurst * 0.45;
    ctx.drawImage(noise, ox, oy, 720, 405, 0, 0, W, H);
    ctx.restore();
  }

  // 5. Rolling VHS horizontal tracking bar
  const rollY = ((timeSec * 140) % (H + 90)) - 45;
  ctx.fillStyle = `rgba(220, 235, 255, ${display.reducedFlashing ? 0.035 : 0.075})`;
  ctx.fillRect(0, rollY - 12, W, 24);

  // 6. Static burst lines (only prominent during cam switch / movement burst)
  if (snapshot.cameraStaticBurst > 0.04) {
    const staticStrength = snapshot.cameraStaticBurst * 0.68;
    ctx.fillStyle = `rgba(226, 236, 245, ${staticStrength * 0.38})`;
    const stripeCount = Math.floor(10 + snapshot.cameraStaticBurst * 85);
    for (let i = 0; i < stripeCount; i++) {
      const sy = (i * 97 + Math.floor(timeSec * 380)) % H;
      const sh = 1 + ((i * 7) % 4);
      ctx.fillRect(0, sy, W, sh);
    }
  }

  // 7. Single-draw-call pre-baked scanlines + vignette + CRT border
  ctx.drawImage(getCrtOverlayCanvas(), 0, 0);

  // 8. Top-left Camera Label & Live REC Dot
  const camInfo = CAMERAS[camId];
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  ctx.fillRect(42, 42, 430, 62);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 42, 430, 62);

  if (Math.sin(timeSec * 4.5) > -0.25) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(64, 73, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f4f4f5';
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${camInfo.code} · ${camInfo.name}`, 84, 72);

  ctx.fillStyle = 'rgba(212, 212, 216, 0.72)';
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText('11-12-1987  CCTV FEED', 84, 94);

  ctx.restore();
}

function getCameraEnemyPlacement(
  camId: CameraId,
  id: AnimatronicId,
  index: number,
  total: number
): { x: number; y: number; scale: number } {
  if (camId === CameraId.CAM_09) {
    if (id === AnimatronicId.TOY_BONNIE) return { x: 460, y: 400, scale: 1.35 };
    if (id === AnimatronicId.TOY_FREDDY) return { x: 720, y: 390, scale: 1.42 };
    if (id === AnimatronicId.TOY_CHICA) return { x: 980, y: 400, scale: 1.35 };
  }
  if (camId === CameraId.CAM_08) {
    if (id === AnimatronicId.WITHERED_BONNIE) return { x: 420, y: 480, scale: 1.38 };
    if (id === AnimatronicId.WITHERED_CHICA) return { x: 990, y: 470, scale: 1.36 };
    if (id === AnimatronicId.WITHERED_FREDDY) return { x: 710, y: 460, scale: 1.4 };
    if (id === AnimatronicId.WITHERED_FOXY) return { x: 250, y: 470, scale: 1.3 };
  }
  if (camId === CameraId.CAM_05 || camId === CameraId.CAM_06) {
    return { x: 720 + index * 70, y: 430, scale: 1.65 };
  }
  const spread = (index - (total - 1) / 2) * 230;
  return { x: 720 + spread, y: 450, scale: 1.42 };
}

function getCameraTransitionAnchor(
  camId: CameraId,
  otherLoc: LocationNode,
  anchorPos: { x: number; y: number; scale: number },
  isEntering: boolean
): { x: number; y: number; scale: number; alpha: number } {
  if (camId === CameraId.CAM_05 || camId === CameraId.CAM_06) {
    const towardOffice =
      otherLoc === 'LEFT_VENT_BLIND' || otherLoc === 'RIGHT_VENT_BLIND';
    if (!isEntering && towardOffice) {
      return { x: anchorPos.x, y: anchorPos.y + 45, scale: 2.15, alpha: 0.1 };
    }
    return { x: anchorPos.x, y: anchorPos.y - 24, scale: 0.85, alpha: 0.12 };
  }

  if (camId === CameraId.CAM_07) {
    const towardHall =
      otherLoc === 'HALLWAY_FAR' || otherLoc === 'HALLWAY_NEAR';
    if ((!isEntering && towardHall) || (isEntering && otherLoc === 'HALLWAY_FAR')) {
      return { x: 720, y: 630, scale: 2.0, alpha: 0.08 };
    }
    return { x: 720, y: 425, scale: 0.72, alpha: 0.14 };
  }

  if (camId === CameraId.CAM_03) {
    return { x: 245, y: 430, scale: 0.88, alpha: 0.15 };
  }

  const fromLeft =
    otherLoc === CameraId.CAM_01 ||
    otherLoc === CameraId.CAM_03 ||
    otherLoc === CameraId.CAM_05 ||
    otherLoc === CameraId.CAM_08 ||
    otherLoc === CameraId.CAM_09 ||
    anchorPos.x < 720;

  return {
    x: fromLeft ? -40 : VIRTUAL_WIDTH + 40,
    y: anchorPos.y + 18,
    scale: anchorPos.scale * 0.94,
    alpha: 0.12,
  };
}

function applyRoomAtmosphere(
  ctx: CanvasRenderingContext2D,
  floorTopY: number,
  ambientColor = 'rgba(5, 7, 12, 0.72)'
): void {
  const grime = getWallGrimePattern(ctx);
  if (grime) {
    ctx.save();
    ctx.fillStyle = grime;
    ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, floorTopY);
    ctx.restore();
  }

  const wallShade = ctx.createLinearGradient(0, 0, 0, floorTopY);
  wallShade.addColorStop(0, ambientColor);
  wallShade.addColorStop(0.55, 'rgba(0, 0, 0, 0.08)');
  wallShade.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
  ctx.fillStyle = wallShade;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, floorTopY);

  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(-80, floorTopY - 12, VIRTUAL_WIDTH + 160, 14);
}

function drawCheckeredFloor(ctx: CanvasRenderingContext2D, topY: number, tileW = 68): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  for (let y = topY; y < H; y += tileW * 0.65) {
    const row = Math.floor((y - topY) / (tileW * 0.65));
    for (let x = -80; x < W + 80; x += tileW) {
      const col = Math.floor((x + 80) / tileW);
      ctx.fillStyle = (row + col) % 2 === 0 ? '#2b2f3b' : '#0b0c10';
      ctx.fillRect(x, y, tileW, tileW * 0.65);
    }
  }
  const floorGrad = ctx.createLinearGradient(0, topY, 0, H);
  floorGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  floorGrad.addColorStop(0.35, 'rgba(180, 200, 225, 0.06)');
  floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-80, topY, W + 160, H - topY);
}

function drawPartyRoom1(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 470);
  wallGrad.addColorStop(0, '#0d0f17');
  wallGrad.addColorStop(1, '#1a1f2d');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 470);
  drawCheckeredFloor(ctx, 470, 72);

  ctx.fillStyle = '#3b0764';
  ctx.fillRect(140, 120, 1160, 44);
  ctx.strokeStyle = '#6b21a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(140, 120, 1160, 44);
  ctx.fillStyle = '#e4e4e7';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PARTY ROOM 1 — HAPPY BIRTHDAY!', 720, 149);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(290, 585, 860, 32);

  ctx.fillStyle = '#18181b';
  ctx.fillRect(320, 465, 800, 135);
  const clothGrad = ctx.createLinearGradient(0, 445, 0, 478);
  clothGrad.addColorStop(0, '#d4d4d8');
  clothGrad.addColorStop(1, '#71717a');
  ctx.fillStyle = clothGrad;
  ctx.fillRect(300, 445, 840, 34);

  [420, 580, 760, 920].forEach((hx, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#b91c1c' : '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(hx - 18, 445);
    ctx.lineTo(hx + 18, 445);
    ctx.lineTo(hx, 395);
    ctx.closePath();
    ctx.fill();
  });
}

function drawPartyRoom2(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 490);
  wallGrad.addColorStop(0, '#0d1018');
  wallGrad.addColorStop(1, '#191d29');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 490);
  drawCheckeredFloor(ctx, 490, 64);

  [360, 920].forEach((tx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(tx - 16, 545, 292, 24);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(tx, 460, 260, 95);
    ctx.fillStyle = '#d4d4d8';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(tx + s * 52 + 12, 460, 22, 95);
    }
    ctx.fillStyle = '#27272a';
    ctx.fillRect(tx - 36, 490, 26, 70);
    ctx.fillRect(tx + 270, 490, 26, 70);
  });

  [280, 600, 880, 1150].forEach((sx) => {
    ctx.strokeStyle = 'rgba(212,212,216,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 145);
    ctx.stroke();

    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.arc(sx, 145, 20, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPartyRoom3(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 480);
  wallGrad.addColorStop(0, '#0b0d14');
  wallGrad.addColorStop(1, '#171b26');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 480);
  drawCheckeredFloor(ctx, 480, 70);

  ctx.fillStyle = '#020305';
  ctx.fillRect(140, 180, 220, 360);
  const doorGlow = ctx.createLinearGradient(140, 0, 360, 0);
  doorGlow.addColorStop(0, 'rgba(0,0,0,0.9)');
  doorGlow.addColorStop(1, 'rgba(30,41,59,0.25)');
  ctx.fillStyle = doorGlow;
  ctx.fillRect(140, 180, 220, 360);
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 8;
  ctx.strokeRect(140, 180, 220, 360);

  [540, 610, 960].forEach((bx, idx) => {
    const colors = ['#b91c1c', '#2563eb', '#ca8a04'];
    ctx.strokeStyle = 'rgba(228,228,231,0.3)';
    ctx.beginPath();
    ctx.moveTo(bx, 250 + idx * 14);
    ctx.lineTo(bx, 455);
    ctx.stroke();

    ctx.fillStyle = colors[idx];
    ctx.beginPath();
    ctx.ellipse(bx, 220 + idx * 14, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(540, 455, 580, 34);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(560, 489, 540, 110);
}

function drawPartyRoom4(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 485);
  wallGrad.addColorStop(0, '#0e1019');
  wallGrad.addColorStop(1, '#1a1f2c');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 485);
  drawCheckeredFloor(ctx, 485, 66);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(280, 150, 180, 210);
  ctx.fillRect(980, 150, 180, 210);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(295, 165, 150, 40);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(995, 165, 150, 40);

  [480, 940].forEach((cx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, 620, 110, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d4d4d8';
    ctx.beginPath();
    ctx.ellipse(cx, 480, 150, 45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#27272a';
    ctx.fillRect(cx - 20, 525, 40, 95);
  });
}

function drawVentCamStatic(ctx: CanvasRenderingContext2D, isLeft: boolean): void {
  const shaftGrad = ctx.createRadialGradient(
    VIRTUAL_WIDTH / 2,
    VIRTUAL_HEIGHT / 2,
    40,
    VIRTUAL_WIDTH / 2,
    VIRTUAL_HEIGHT / 2,
    720
  );
  shaftGrad.addColorStop(0, '#040508');
  shaftGrad.addColorStop(0.55, '#131722');
  shaftGrad.addColorStop(1, '#262d3d');
  ctx.fillStyle = shaftGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  const rings = 6;
  for (let i = 0; i < rings; i++) {
    const inset = i * 86;
    ctx.strokeStyle = i % 2 === 0 ? '#323a4b' : '#1f2532';
    ctx.lineWidth = Math.max(4, 14 - i * 1.5);
    ctx.strokeRect(
      110 + inset,
      70 + inset * 0.55,
      VIRTUAL_WIDTH - 220 - inset * 2,
      VIRTUAL_HEIGHT - 140 - inset * 1.1
    );
  }

  ctx.fillStyle = '#272c38';
  if (isLeft) {
    ctx.fillRect(140, 120, 28, VIRTUAL_HEIGHT - 240);
  } else {
    ctx.fillRect(VIRTUAL_WIDTH - 180, 140, 34, VIRTUAL_HEIGHT - 280);
  }
}

function drawMainHallCam(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#07090e';
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  const leftWall = ctx.createLinearGradient(0, 0, 480, 0);
  leftWall.addColorStop(0, '#1e2433');
  leftWall.addColorStop(1, '#0b0d14');
  ctx.fillStyle = leftWall;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(480, 200);
  ctx.lineTo(480, 580);
  ctx.lineTo(0, 810);
  ctx.closePath();
  ctx.fill();

  const rightWall = ctx.createLinearGradient(VIRTUAL_WIDTH, 0, VIRTUAL_WIDTH - 480, 0);
  rightWall.addColorStop(0, '#1e2433');
  rightWall.addColorStop(1, '#0b0d14');
  ctx.fillStyle = rightWall;
  ctx.beginPath();
  ctx.moveTo(VIRTUAL_WIDTH, 0);
  ctx.lineTo(VIRTUAL_WIDTH - 480, 200);
  ctx.lineTo(VIRTUAL_WIDTH - 480, 580);
  ctx.lineTo(VIRTUAL_WIDTH, 810);
  ctx.closePath();
  ctx.fill();

  applyRoomAtmosphere(ctx, 560, 'rgba(0,0,0,0.45)');
  drawCheckeredFloor(ctx, 560, 74);

  ctx.fillStyle = '#020305';
  ctx.fillRect(580, 240, 280, 320);
  const hallGlow = ctx.createRadialGradient(720, 230, 12, 720, 360, 220);
  hallGlow.addColorStop(0, 'rgba(180, 195, 220, 0.16)');
  hallGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = hallGlow;
  ctx.fillRect(500, 180, 440, 380);
}

function drawPartsAndServiceCam(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 520);
  wallGrad.addColorStop(0, '#05060a');
  wallGrad.addColorStop(1, '#12151f');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 520);

  const floorGrad = ctx.createLinearGradient(0, 520, 0, VIRTUAL_HEIGHT);
  floorGrad.addColorStop(0, '#0d0f14');
  floorGrad.addColorStop(1, '#181b24');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-80, 520, VIRTUAL_WIDTH + 160, 290);

  ctx.fillStyle = '#27272a';
  ctx.fillRect(160, 230, 340, 18);
  ctx.fillRect(940, 230, 340, 18);
  ctx.fillStyle = '#52525b';
  ctx.beginPath();
  ctx.arc(240, 200, 30, 0, Math.PI * 2);
  ctx.arc(360, 200, 30, 0, Math.PI * 2);
  ctx.arc(1040, 200, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.fillRect(460, 520, 520, 130);
}

function drawShowStageStatic(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#08090f';
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  for (let x = 80; x < VIRTUAL_WIDTH - 80; x += 64) {
    const fold = ctx.createLinearGradient(x, 0, x + 64, 0);
    fold.addColorStop(0, '#3b0764');
    fold.addColorStop(0.5, '#581c87');
    fold.addColorStop(1, '#240442');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 60, 64, 480);
  }

  const stageGrad = ctx.createLinearGradient(0, 510, 0, 650);
  stageGrad.addColorStop(0, '#272c3a');
  stageGrad.addColorStop(1, '#11141c');
  ctx.fillStyle = stageGrad;
  ctx.fillRect(140, 510, VIRTUAL_WIDTH - 280, 160);
  drawCheckeredFloor(ctx, 640, 68);
}

function drawGameAreaStatic(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 510);
  wallGrad.addColorStop(0, '#0a0d16');
  wallGrad.addColorStop(1, '#141926');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 510);
  drawCheckeredFloor(ctx, 510, 64);

  [210, 360, 510, 960, 1110].forEach((ax, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#172554' : '#450a0a';
    ctx.fillRect(ax, 270, 110, 250);
  });

  ctx.fillStyle = '#a16207';
  ctx.fillRect(660, 160, 120, 40);
}

function drawPrizeCornerStatic(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 535);
  wallGrad.addColorStop(0, '#090a12');
  wallGrad.addColorStop(1, '#141622');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 535);
  drawCheckeredFloor(ctx, 535, 64);

  ctx.fillStyle = '#18181b';
  ctx.fillRect(920, 170, 380, 340);
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(935, 250 + row * 95, 350, 12);
    ['#8b4e27', '#3b82f6', '#facc15', '#dc2626'].forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(980 + idx * 80, 226 + row * 95, 22, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawPrizeCornerBoxAndPuppet(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeSec: number
): void {
  const boxX = 430;
  const boxY = 390;
  const boxW = 290;
  const boxH = 220;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(boxX - 18, boxY + boxH - 12, boxW + 36, 26);

  const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY);
  boxGrad.addColorStop(0, '#581c87');
  boxGrad.addColorStop(0.5, '#7e22ce');
  boxGrad.addColorStop(1, '#3b0764');
  ctx.fillStyle = boxGrad;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  ctx.fillStyle = '#eab308';
  ctx.fillRect(boxX + 125, boxY, 40, boxH);
  ctx.fillRect(boxX, boxY + 90, boxW, 36);

  if (snapshot.puppetStage === 1) {
    drawAnimatronic(ctx, AnimatronicId.PUPPET, {
      x: boxX + 145,
      y: boxY + 25,
      scale: 0.95,
      pose: 'room',
      time: timeSec,
      walkPhase: timeSec * 1.5,
    });
  } else if (snapshot.puppetStage === 2) {
    drawAnimatronic(ctx, AnimatronicId.PUPPET, {
      x: boxX + 145,
      y: boxY - 45,
      scale: 1.25,
      pose: 'room',
      time: timeSec,
      walkPhase: timeSec * 2.2,
      isMoving: true,
    });
  }

  ctx.save();
  if (snapshot.puppetStage > 0) {
    ctx.translate(boxX, boxY);
    ctx.rotate(-0.22 * snapshot.puppetStage);
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(-12, -32, boxW + 24, 34);
  } else {
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(boxX - 12, boxY - 32, boxW + 24, 34);
  }
  ctx.restore();

  if (snapshot.puppetStage === 3) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
    ctx.fillRect(boxX, boxY - 80, boxW, 80);
  }
}

function drawKidsCoveCam(ctx: CanvasRenderingContext2D): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 510);
  wallGrad.addColorStop(0, '#0c0b14');
  wallGrad.addColorStop(1, '#191626');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

  applyRoomAtmosphere(ctx, 510);
  drawCheckeredFloor(ctx, 510, 68);

  ctx.fillStyle = '#701a45';
  ctx.fillRect(210, 110, 1020, 380);
  ctx.fillStyle = '#172554';
  for (let x = 230; x < 1200; x += 130) {
    ctx.fillRect(x, 110, 55, 380);
  }

  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(540, 135, 360, 54);
  ctx.fillStyle = '#be185d';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("KID'S COVE", 720, 173);
}
