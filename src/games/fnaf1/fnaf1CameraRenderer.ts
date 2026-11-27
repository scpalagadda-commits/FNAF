import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../game/constants';
import { getHalfResNoiseCanvas, getWallGrimePattern } from '../../game/textures';
import { DisplaySettings } from '../../game/types';
import { drawFnaf1Animatronic } from './fnaf1Animatronics';
import { FNAF1_CAMERAS } from './fnaf1Constants';
import { Fnaf1CamId, Fnaf1EnemyId, Fnaf1Snapshot } from './fnaf1Types';

const roomCache = new Map<Fnaf1CamId, HTMLCanvasElement>();
let crtOverlayCache: HTMLCanvasElement | null = null;

function getCrtOverlay(): HTMLCanvasElement {
  if (crtOverlayCache) return crtOverlayCache;
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < H; y += 4) {
      g.fillRect(0, y, W, 1);
    }
    const vig = g.createRadialGradient(W / 2, H / 2, 290, W / 2, H / 2, 860);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.88)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(228, 228, 231, 0.35)';
    g.lineWidth = 3;
    g.strokeRect(24, 24, W - 48, H - 48);
  }
  crtOverlayCache = c;
  return c;
}

function getStaticRoom(camId: Fnaf1CamId): HTMLCanvasElement {
  const existing = roomCache.get(camId);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = VIRTUAL_WIDTH + 160;
  c.height = VIRTUAL_HEIGHT;
  const g = c.getContext('2d');
  if (g) {
    g.save();
    g.translate(80, 0);
    g.fillStyle = '#090a0e';
    g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);

    switch (camId) {
      case Fnaf1CamId.CAM_1A: {
        // Show Stage curtains & raised wooden platform
        for (let x = 100; x < VIRTUAL_WIDTH - 100; x += 68) {
          g.fillStyle = Math.floor(x / 68) % 2 === 0 ? '#3b0764' : '#240442';
          g.fillRect(x, 60, 68, 480);
        }
        g.fillStyle = '#261b12';
        g.fillRect(140, 500, VIRTUAL_WIDTH - 280, 150);
        drawCheckerFloor(g, 635);
        break;
      }
      case Fnaf1CamId.CAM_1B: {
        // Large Dining Area
        g.fillStyle = '#14151c';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, 480);
        drawCheckerFloor(g, 480);
        [240, 620, 980].forEach((tx) => {
          g.fillStyle = '#d4d4d8';
          g.fillRect(tx, 460, 220, 28);
          g.fillStyle = '#27272a';
          g.fillRect(tx + 20, 488, 180, 95);
        });
        break;
      }
      case Fnaf1CamId.CAM_1C: {
        // Pirate Cove backdrop
        g.fillStyle = '#110f1a';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, 510);
        drawCheckerFloor(g, 510);
        g.fillStyle = '#1f192e';
        g.fillRect(360, 480, 720, 55);
        // "SORRY! OUT OF ORDER" wooden sign
        g.fillStyle = '#5c4028';
        g.fillRect(185, 380, 165, 95);
        g.fillStyle = '#f4f4f5';
        g.font = 'bold 16px sans-serif';
        g.textAlign = 'center';
        g.fillText('SORRY!', 267, 418);
        g.fillText('OUT OF ORDER', 267, 444);
        break;
      }
      case Fnaf1CamId.CAM_2A:
      case Fnaf1CamId.CAM_4A: {
        // Long Hallway
        g.fillStyle = '#121319';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(480, 190);
        g.lineTo(480, 560);
        g.lineTo(0, 810);
        g.closePath();
        g.moveTo(VIRTUAL_WIDTH, 0);
        g.lineTo(VIRTUAL_WIDTH - 480, 190);
        g.lineTo(VIRTUAL_WIDTH - 480, 560);
        g.lineTo(VIRTUAL_WIDTH, 810);
        g.closePath();
        g.fill();
        drawCheckerFloor(g, 560);
        g.fillStyle = '#030406';
        g.fillRect(580, 220, 280, 340);
        break;
      }
      case Fnaf1CamId.CAM_2B:
      case Fnaf1CamId.CAM_4B: {
        // Narrow Corner near Office Door
        g.fillStyle = '#14151a';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, 530);
        drawCheckerFloor(g, 530);
        g.fillStyle = '#040507';
        g.fillRect(camId === Fnaf1CamId.CAM_2B ? 160 : 960, 170, 280, 370);
        // Poster on wall
        g.fillStyle = '#292218';
        g.fillRect(620, 165, 200, 240);
        break;
      }
      case Fnaf1CamId.CAM_3: {
        // Supply Closet
        g.fillStyle = '#131419';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, 520);
        drawCheckerFloor(g, 520);
        g.fillStyle = '#27272a';
        g.fillRect(200, 190, 320, 18);
        g.fillRect(200, 310, 320, 18);
        g.fillRect(920, 250, 320, 18);
        break;
      }
      case Fnaf1CamId.CAM_5: {
        // Backstage spare heads
        g.fillStyle = '#0d0e13';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, 520);
        g.fillStyle = '#18181b';
        g.fillRect(-80, 520, VIRTUAL_WIDTH + 160, 290);
        g.fillStyle = '#27272a';
        g.fillRect(190, 220, 1060, 18);
        [300, 480, 960, 1140].forEach((hx) => {
          g.fillStyle = '#52525b';
          g.beginPath();
          g.arc(hx, 188, 30, 0, Math.PI * 2);
          g.fill();
        });
        break;
      }
      case Fnaf1CamId.CAM_6: {
        // Kitchen (audio only!)
        g.fillStyle = '#040406';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);
        break;
      }
      case Fnaf1CamId.CAM_7: {
        // Restrooms
        g.fillStyle = '#161820';
        g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, 510);
        drawCheckerFloor(g, 510);
        g.fillStyle = '#050608';
        g.fillRect(280, 180, 240, 330);
        g.fillRect(920, 180, 240, 330);
        break;
      }
    }

    const grime = getWallGrimePattern(g);
    if (grime && camId !== Fnaf1CamId.CAM_6) {
      g.fillStyle = grime;
      g.fillRect(-80, 0, VIRTUAL_WIDTH + 160, VIRTUAL_HEIGHT);
    }
    g.restore();
  }
  roomCache.set(camId, c);
  return c;
}

function drawCheckerFloor(ctx: CanvasRenderingContext2D, topY: number): void {
  for (let y = topY; y < VIRTUAL_HEIGHT; y += 44) {
    const row = Math.floor((y - topY) / 44);
    for (let x = -80; x < VIRTUAL_WIDTH + 80; x += 68) {
      const col = Math.floor((x + 80) / 68);
      ctx.fillStyle = (row + col) % 2 === 0 ? '#272932' : '#090a0e';
      ctx.fillRect(x, y, 68, 44);
    }
  }
}

export function renderFnaf1CameraFeed(
  ctx: CanvasRenderingContext2D,
  snap: Fnaf1Snapshot,
  display: DisplaySettings,
  timeSec: number
): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const camId = snap.selectedCamera;

  ctx.save();
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);

  if (camId === Fnaf1CamId.CAM_6) {
    // Kitchen Camera Disabled - Audio Only!
    ctx.fillStyle = '#e4e4e7';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('- CAMERA DISABLED -', W / 2, H / 2 - 22);
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '24px "JetBrains Mono", monospace';
    ctx.fillText('AUDIO ONLY', W / 2, H / 2 + 22);
    if (snap.kitchenNoiseTimer > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '18px "JetBrains Mono", monospace';
      ctx.fillText('[ POTS & PANS CLATTER DETECTED ]', W / 2, H / 2 + 70);
    }
  } else {
    const sweep = Math.sin(timeSec * 0.42) * 28;
    ctx.save();
    ctx.translate(sweep, 0);
    ctx.drawImage(getStaticRoom(camId), -80, 0);

    // Pirate Cove 4 curtain stages + Foxy
    if (camId === Fnaf1CamId.CAM_1C) {
      const gap = snap.foxyStage === 0 ? 10 : snap.foxyStage === 1 ? 80 : snap.foxyStage === 2 ? 180 : 280;
      if (snap.foxyStage === 1 || snap.foxyStage === 2) {
        drawFnaf1Animatronic(ctx, Fnaf1EnemyId.FOXY, {
          x: 720,
          y: 360,
          scale: snap.foxyStage === 2 ? 1.55 : 1.3,
          pose: 'room',
          nightEyes: true,
        });
      }
      ctx.fillStyle = '#581c87';
      ctx.fillRect(360, 75, 360 - gap / 2, 410);
      ctx.fillRect(720 + gap / 2, 75, 360 - gap / 2, 410);
      ctx.fillStyle = '#facc15';
      for (let sx = 410; sx < 1030; sx += 110) {
        if (sx < 720 - gap / 2 || sx > 720 + gap / 2) {
          ctx.beginPath();
          ctx.arc(sx, 200, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Foxy running down West Hall (CAM 2A)!
    if (camId === Fnaf1CamId.CAM_2A && snap.foxyRunTimer > 0) {
      const progress = 1 - Math.max(0, Math.min(1, snap.foxyRunTimer / 4.2));
      const runY = 390 + progress * 170;
      const runScale = 0.72 + progress * 1.4;
      drawFnaf1Animatronic(ctx, Fnaf1EnemyId.FOXY, {
        x: 720 + Math.sin(timeSec * 16) * 24,
        y: runY,
        scale: runScale,
        pose: 'run',
        nightEyes: true,
        walkPhase: timeSec * 14,
        isMoving: true,
      });
    }

    // Regular occupants (with smooth walk-in)
    const occupants = Object.values(snap.enemies).filter(
      (e) =>
        e.active &&
        e.id !== Fnaf1EnemyId.FOXY &&
        e.id !== Fnaf1EnemyId.GOLDEN_FREDDY &&
        e.location === camId
    );
    occupants.forEach((enemy, idx) => {
      let tx = 720;
      let ty = 430;
      let sc = 1.45;
      if (camId === Fnaf1CamId.CAM_1A) {
        tx =
          enemy.id === Fnaf1EnemyId.BONNIE
            ? 470
            : enemy.id === Fnaf1EnemyId.FREDDY
            ? 720
            : 970;
        ty = 385;
        sc = enemy.id === Fnaf1EnemyId.FREDDY ? 1.42 : 1.36;
      } else {
        tx = 720 + (idx - (occupants.length - 1) / 2) * 220;
      }

      const t = enemy.moveTransition;
      const drawX = t < 1 ? tx + (1 - t) * -140 : tx;
      drawFnaf1Animatronic(ctx, enemy.id, {
        x: drawX,
        y: ty,
        scale: sc,
        pose: camId === Fnaf1CamId.CAM_1A ? 'stage' : 'room',
        nightEyes: camId !== Fnaf1CamId.CAM_1A,
        walkPhase: enemy.walkPhase,
        isMoving: t < 1,
        alpha: 0.25 + t * 0.75,
      });
    });

    ctx.restore();
  }

  // Analog noise + rolling VHS tracking + cached CRT scanlines/vignette
  if (!display.performanceMode) {
    const noise = getHalfResNoiseCanvas();
    const ox = Math.floor((timeSec * 115) % 64);
    const oy = Math.floor((timeSec * 93) % 64);
    ctx.save();
    ctx.globalAlpha = 0.22 + snap.cameraStaticBurst * 0.45;
    ctx.drawImage(noise, ox, oy, 720, 405, 0, 0, W, H);
    ctx.restore();
  }

  if (snap.cameraStaticBurst > 0.04) {
    ctx.fillStyle = `rgba(226, 236, 245, ${snap.cameraStaticBurst * 0.28})`;
    for (let i = 0; i < 18; i++) {
      ctx.fillRect(0, (i * 89 + Math.floor(timeSec * 400)) % H, W, 2);
    }
  }

  ctx.drawImage(getCrtOverlay(), 0, 0);

  // Camera Label
  const info = FNAF1_CAMERAS[camId];
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(42, 42, 420, 58);
  if (Math.sin(timeSec * 4.5) > -0.25) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(64, 71, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4f4f5';
  ctx.font = 'bold 23px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${info.code} · ${info.name}`, 84, 79);

  ctx.restore();
}
