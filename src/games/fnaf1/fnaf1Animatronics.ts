import { getLimbSwing, makeCylGrad, makeSphereGrad } from '../../game/animatronics';
import { Fnaf1EnemyId } from './fnaf1Types';

export interface DrawFnaf1Options {
  x: number;
  y: number;
  scale?: number;
  alpha?: number;
  silhouetteOnly?: boolean;
  nightEyes?: boolean;
  walkPhase?: number;
  isMoving?: boolean;
  pose?: 'stage' | 'room' | 'door' | 'run' | 'slump' | 'jumpscare';
}

export function drawFnaf1Animatronic(
  ctx: CanvasRenderingContext2D,
  id: Fnaf1EnemyId,
  opts: DrawFnaf1Options
): void {
  const {
    x,
    y,
    scale = 1,
    alpha = 1,
    silhouetteOnly = false,
    nightEyes = true,
    walkPhase = 0,
    isMoving = false,
    pose = 'room',
  } = opts;

  const swing = getLimbSwing(walkPhase, isMoving || pose === 'run');
  const slumpY = pose === 'slump' ? 28 : 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + slumpY + (pose === 'slump' ? 0 : swing.torsoBobY));
  ctx.scale(scale, scale);

  if (silhouetteOnly) {
    ctx.fillStyle = '#07080b';
    ctx.beginPath();
    ctx.roundRect(-38, -50, 76, 120, 14);
    ctx.arc(0, -84, 34, 0, Math.PI * 2);
    ctx.fill();
    if (nightEyes) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-13, -86, 4, 0, Math.PI * 2);
      ctx.arc(13, -86, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  let hi = '#9c6638';
  let mid = '#6b4222';
  let dark = '#361f0e';
  let belly = '#a87849';

  if (id === Fnaf1EnemyId.BONNIE) {
    hi = '#6d6cc7';
    mid = '#48479c';
    dark = '#222159';
    belly = '#9392e0';
  } else if (id === Fnaf1EnemyId.CHICA) {
    hi = '#facc15';
    mid = '#ca9a04';
    dark = '#715102';
    belly = '#fef08a';
  } else if (id === Fnaf1EnemyId.FOXY) {
    hi = '#c24135';
    mid = '#8f261d';
    dark = '#45100c';
    belly = '#d97757';
  } else if (id === Fnaf1EnemyId.GOLDEN_FREDDY) {
    hi = '#e0b83a';
    mid = '#a8821d';
    dark = '#4f3a08';
    belly = '#f2d46b';
  }

  // Legs
  const legSpread = pose === 'run' ? 24 : 20;
  [-1, 1].forEach((side) => {
    const lx = side * legSpread;
    const rot = side < 0 ? swing.leftLegRot : swing.rightLegRot;
    const lift = side < 0 ? swing.leftLegY : swing.rightLegY;
    ctx.save();
    ctx.translate(lx, 42 + lift);
    ctx.rotate(pose === 'slump' ? side * 0.48 : rot);
    if (id === Fnaf1EnemyId.FOXY) {
      // Torn shorts + exposed metal endoskeleton shins
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(-13, 0, 26, 26);
      ctx.fillStyle = makeCylGrad(ctx, 0, 12, '#71717a', '#3f3f46', '#18181b');
      ctx.fillRect(-6, 26, 12, 46);
      ctx.fillRect(-13, 66, 26, 14);
    } else {
      ctx.fillStyle = makeCylGrad(ctx, 0, 26, hi, mid, dark);
      ctx.beginPath();
      ctx.roundRect(-13, 0, 26, 68, 7);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(0, 74, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Torso
  ctx.fillStyle = makeCylGrad(ctx, 0, 76, hi, mid, dark);
  ctx.beginPath();
  ctx.roundRect(-38, -46, 76, 94, 18);
  ctx.fill();

  if (id !== Fnaf1EnemyId.CHICA) {
    ctx.fillStyle = makeCylGrad(ctx, 0, 50, belly, mid, dark);
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Chica "LET'S EAT!!!" Bib
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.roundRect(-25, -42, 50, 42, 10);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("LET'S EAT!", 0, -18);
  }

  // Arms
  [-1, 1].forEach((side) => {
    const rot =
      pose === 'run' && side > 0
        ? -0.9
        : pose === 'slump'
        ? side * 0.25
        : side < 0
        ? swing.leftArmRot
        : swing.rightArmRot;
    ctx.save();
    ctx.translate(side * 44, -34);
    ctx.rotate(rot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 22, hi, mid, dark);
    ctx.beginPath();
    ctx.roundRect(-11, 0, 22, 64, 8);
    ctx.fill();

    if (id === Fnaf1EnemyId.FOXY && side > 0) {
      // Pirate Hook
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(4, 74, 11, Math.PI, Math.PI * 2.25);
      ctx.stroke();
    } else if (id === Fnaf1EnemyId.FREDDY && side > 0 && pose === 'stage') {
      // Microphone
      ctx.fillStyle = '#27272a';
      ctx.fillRect(-3, 56, 6, 18);
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(0, 54, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === Fnaf1EnemyId.BONNIE && side < 0 && pose === 'stage') {
      // Red Guitar silhouette
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(-6, 54, 22, 14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-26, 20, 7, 36);
    }
    ctx.restore();
  });

  // Bowtie (Freddy / Bonnie / Golden Freddy)
  if (id === Fnaf1EnemyId.FREDDY || id === Fnaf1EnemyId.BONNIE || id === Fnaf1EnemyId.GOLDEN_FREDDY) {
    ctx.fillStyle = id === Fnaf1EnemyId.BONNIE ? '#dc2626' : '#09090b';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-16, -42);
    ctx.lineTo(-16, -26);
    ctx.closePath();
    ctx.moveTo(0, -34);
    ctx.lineTo(16, -42);
    ctx.lineTo(16, -26);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  ctx.save();
  ctx.translate(0, -84);
  ctx.rotate(pose === 'slump' ? -0.26 : swing.headTilt);

  // Ears
  if (id === Fnaf1EnemyId.BONNIE) {
    [-16, 16].forEach((ex) => {
      ctx.fillStyle = makeCylGrad(ctx, ex, 16, hi, mid, dark);
      ctx.beginPath();
      ctx.roundRect(ex - 8, -76, 16, 48, 7);
      ctx.fill();
    });
  } else if (id === Fnaf1EnemyId.FOXY) {
    [-1, 1].forEach((s) => {
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.moveTo(s * 18, -22);
      ctx.lineTo(s * 36, -54);
      ctx.lineTo(s * 36, -16);
      ctx.closePath();
      ctx.fill();
    });
  } else if (id !== Fnaf1EnemyId.CHICA) {
    [-26, 26].forEach((ex) => {
      ctx.fillStyle = makeSphereGrad(ctx, ex, -28, 12, hi, mid, dark);
      ctx.beginPath();
      ctx.arc(ex, -28, 12, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Main head cranium
  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 36, hi, mid, dark);
  ctx.beginPath();
  ctx.roundRect(-34, -34, 68, 62, 22);
  ctx.fill();

  // Top hat (Freddy / Golden Freddy)
  if (id === Fnaf1EnemyId.FREDDY || id === Fnaf1EnemyId.GOLDEN_FREDDY) {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-20, -40, 40, 7);
    ctx.fillRect(-13, -64, 26, 25);
  }

  // Snout or Beak
  if (id === Fnaf1EnemyId.CHICA) {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(14, 2);
    ctx.lineTo(0, 22);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = makeSphereGrad(ctx, 0, 8, 18, belly, mid, dark);
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Jaw teeth
  ctx.fillStyle = '#e5e7eb';
  for (let tx = -14; tx <= 14; tx += 7) {
    ctx.fillRect(tx - 2, 18, 4, 6);
  }

  // Eye sockets & eyes
  ctx.fillStyle = '#050507';
  ctx.beginPath();
  ctx.arc(-13, -8, 9, 0, Math.PI * 2);
  ctx.arc(13, -8, 9, 0, Math.PI * 2);
  ctx.fill();

  if (id === Fnaf1EnemyId.GOLDEN_FREDDY) {
    // Empty dark sockets with tiny pinpoint white pinpricks
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-14, -9, 2, 2);
    ctx.fillRect(12, -9, 2, 2);
  } else {
    const eyeColor =
      id === Fnaf1EnemyId.FREDDY
        ? '#38bdf8'
        : id === Fnaf1EnemyId.BONNIE
        ? '#c026d3'
        : id === Fnaf1EnemyId.CHICA
        ? '#a855f7'
        : '#eab308';

    [-13, 13].forEach((ex, idx) => {
      if (id === Fnaf1EnemyId.FOXY && idx === 1) {
        // Eyepatch
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(ex, -8, 10, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.fillStyle = nightEyes ? '#0f172a' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(ex, -8, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = nightEyes ? '#ffffff' : eyeColor;
      ctx.beginPath();
      ctx.arc(ex, -8, nightEyes ? 2.4 : 3.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore(); // head
  ctx.restore();
}
