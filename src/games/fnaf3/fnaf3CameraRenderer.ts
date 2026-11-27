import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../game/constants';
import { getHalfResNoiseCanvas, getVignetteCanvas } from '../../game/textures';
import { DisplaySettings } from '../../game/types';
import { drawPhantom, drawSpringtrap } from './fnaf3Animatronics';
import { FNAF3_CAMERAS, FNAF3_VENTS } from './fnaf3Constants';
import { Fnaf3CamId, Fnaf3Snapshot, Fnaf3VentId } from './fnaf3Types';

const camRoomCache = new Map<string, HTMLCanvasElement>();

function getStaticFnaf3CamRoom(key: string, isVent: boolean): HTMLCanvasElement {
  const existing = camRoomCache.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = VIRTUAL_WIDTH;
  c.height = VIRTUAL_HEIGHT;
  const g = c.getContext('2d', { alpha: false });
  if (!g) return c;

  // Sickly green-tinted night vision horror room
  const wallGrad = g.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  wallGrad.addColorStop(0, '#070a05');
  wallGrad.addColorStop(0.5, isVent ? '#141910' : '#1b2212');
  wallGrad.addColorStop(1, '#080b06');
  g.fillStyle = wallGrad;
  g.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  if (isVent) {
    // Metal vent shaft perspective walls
    g.strokeStyle = '#333d25';
    g.lineWidth = 4;
    g.strokeRect(210, 120, 860, 480);
    g.strokeRect(380, 215, 520, 290);
    for (let i = 0; i < 4; i++) {
      const x1 = i < 2 ? 0 : VIRTUAL_WIDTH;
      const y1 = i % 2 === 0 ? 0 : VIRTUAL_HEIGHT;
      const x2 = i < 2 ? 380 : 900;
      const y2 = i % 2 === 0 ? 215 : 505;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    }
    // Vent floor ribs
    g.fillStyle = '#0e130b';
    for (let y = 510; y < VIRTUAL_HEIGHT; y += 34) {
      g.fillRect(180, y, 920, 12);
    }
  } else {
    // Attraction hallway / display room geometry
    g.fillStyle = '#0d1209';
    g.fillRect(0, 520, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 520);

    // Checkered decayed corridor strip
    for (let x = 80; x < VIRTUAL_WIDTH - 80; x += 48) {
      g.fillStyle = (x / 48) % 2 === 0 ? '#12180c' : '#2c341d';
      g.fillRect(x, 455, 48, 22);
    }

    // Wall posters / Freddy prop cases / arcade machines by cam room
    g.fillStyle = '#12160c';
    g.fillRect(190, 155, 220, 300);
    g.strokeStyle = '#2d351e';
    g.lineWidth = 4;
    g.strokeRect(190, 155, 220, 300);

    if (key === Fnaf3CamId.CAM_05) {
      // Arcade cabinet screen for Phantom Chica encounter
      g.fillStyle = '#151910';
      g.fillRect(820, 235, 195, 310);
      g.fillStyle = '#283c24';
      g.fillRect(845, 265, 145, 105);
      g.fillStyle = '#6ba368';
      g.font = 'bold 14px monospace';
      g.fillText('CHICA PARTY', 868, 315);
    } else if (key === Fnaf3CamId.CAM_08) {
      // Puppet mask / attraction poster
      g.fillStyle = '#2b331d';
      g.fillRect(540, 145, 180, 230);
    }

    // Ceiling cables & rusted overhead pipes
    g.fillStyle = '#1c2214';
    g.fillRect(0, 62, VIRTUAL_WIDTH, 20);
    g.strokeStyle = '#0a0d07';
    g.lineWidth = 3;
    for (let x = 140; x < VIRTUAL_WIDTH; x += 260) {
      g.beginPath();
      g.moveTo(x, 0);
      g.quadraticCurveTo(x + 25, 110, x - 12, 195);
      g.stroke();
    }
  }

  camRoomCache.set(key, c);
  return c;
}

export function renderFnaf3CameraFeed(
  ctx: CanvasRenderingContext2D,
  snap: Fnaf3Snapshot,
  display: DisplaySettings,
  tSec: number
): void {
  // Camera Error State -> Heavy static & error message
  if (snap.systems.camera === 'ERROR') {
    ctx.fillStyle = '#050705';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.save();
    ctx.globalAlpha = 0.72;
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

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('CAMERA SYSTEM ERROR', 110, 210);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '18px monospace';
    ctx.fillText('- VIDEO SIGNAL LOST - REBOOT CAMERA IN MAINTENANCE [A] -', 110, 255);
    return;
  }

  const isVent = snap.mapMode === 'VENT';
  const activeKey = isVent ? snap.selectedVent : snap.selectedCam;
  const staticRoom = getStaticFnaf3CamRoom(activeKey, isVent);

  ctx.drawImage(staticRoom, 0, 0);

  // Subtle swaying ceiling spotlight
  const pan = Math.sin(tSec * 0.45) * 45;

  // Render Springtrap if present in viewed room/vent with smooth walk-in / crawl transition
  if (snap.springtrap.location === activeKey) {
    const tr = Math.max(0, Math.min(1, snap.springtrap.moveTransition));
    const ease = tr * tr * (3 - 2 * tr);
    const stillMoving = tr < 0.96;

    if (isVent) {
      const startY = 335;
      const endY = 408;
      drawSpringtrap(ctx, {
        x: 640 + pan * 0.4,
        y: startY + (endY - startY) * ease,
        scale: 1.35 + 0.55 * ease,
        pose: 'vent',
        walkPhase: snap.springtrap.walkPhase,
        isMoving: true,
        time: tSec,
      });
    } else {
      const targetScale = snap.selectedCam === Fnaf3CamId.CAM_02 ? 1.85 : 1.38;
      const offsetX = (1 - ease) * -110;
      drawSpringtrap(ctx, {
        x: 640 + pan * 0.5 + offsetX,
        y: 395,
        scale: targetScale * (0.85 + 0.15 * ease),
        pose: 'room',
        walkPhase: snap.springtrap.walkPhase,
        isMoving: stillMoving,
        time: tSec,
      });
    }
  }

  // Sealed Vent Blast Door Grate visual
  if (isVent && snap.sealedVent === (activeKey as Fnaf3VentId)) {
    ctx.fillStyle = 'rgba(22, 26, 18, 0.92)';
    ctx.fillRect(365, 200, 550, 320);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.strokeRect(365, 200, 550, 320);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('VENT SEALED', 555, 368);
  }

  // Phantom anomaly inside currently viewed camera
  if (!isVent && snap.camPhantom && snap.camPhantom.cam === snap.selectedCam) {
    drawPhantom(ctx, snap.camPhantom.id, 650, 375, 1.75, tSec, 0.9);
  }

  // Audio Lure expanding sonic wave pulse
  if (!isVent && snap.audioPulseCam === snap.selectedCam && snap.audioPulseTimer > 0) {
    const elapsed = Math.max(0, 3.5 - snap.audioPulseTimer);
    const r = (elapsed * 180) % 240;
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 340, Math.max(1, 35 + r), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#bef264';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(')) AUDIO LURE ACTIVE ((', 518, 120);
  }

  // Greenish night-vision color wash & vignette
  ctx.fillStyle = 'rgba(26, 48, 18, 0.16)';
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  ctx.drawImage(getVignetteCanvas(), 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // CRT scanline & grain
  if (!display.performanceMode && !display.reducedFlashing) {
    ctx.save();
    ctx.globalAlpha = 0.25 + snap.cameraStaticBurst * 0.45;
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

  // Camera Label Overlay
  const label = isVent
    ? `${FNAF3_VENTS[snap.selectedVent].code} - ${FNAF3_VENTS[snap.selectedVent].name}`
    : `${FNAF3_CAMERAS[snap.selectedCam].code} - ${FNAF3_CAMERAS[snap.selectedCam].name}`;

  ctx.fillStyle = 'rgba(12, 18, 10, 0.8)';
  ctx.fillRect(34, 28, 430, 40);
  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 28, 430, 40);

  ctx.fillStyle = '#d9f99d';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(label.toUpperCase(), 48, 54);
}
