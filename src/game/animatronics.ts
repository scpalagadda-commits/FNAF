import { AnimatronicId } from './types';

export type AnimatronicPose =
  | 'stage'
  | 'room'
  | 'hall_far'
  | 'hall_near'
  | 'vent'
  | 'office'
  | 'ceiling'
  | 'jumpscare';

export interface DrawAnimatronicOptions {
  x: number;
  y: number;
  scale?: number;
  pose?: AnimatronicPose;
  nightEyes?: boolean;
  alpha?: number;
  time?: number;
  walkPhase?: number;
  isMoving?: boolean;
  silhouetteOnly?: boolean;
}

interface LimbSwing {
  leftLegY: number;
  rightLegY: number;
  leftLegRot: number;
  rightLegRot: number;
  leftArmRot: number;
  rightArmRot: number;
  torsoBobY: number;
  headTilt: number;
}

export function getLimbSwing(walkPhase: number, isMoving: boolean): LimbSwing {
  if (!isMoving) {
    const idle = Math.sin(walkPhase);
    return {
      leftLegY: 0,
      rightLegY: 0,
      leftLegRot: 0,
      rightLegRot: 0,
      leftArmRot: idle * 0.025,
      rightArmRot: -idle * 0.025,
      torsoBobY: idle * 1.4,
      headTilt: Math.sin(walkPhase * 0.7) * 0.035,
    };
  }
  const s = Math.sin(walkPhase);
  const c = Math.cos(walkPhase);
  return {
    leftLegY: Math.max(0, s) * -10,
    rightLegY: Math.max(0, -s) * -10,
    leftLegRot: s * 0.16,
    rightLegRot: -s * 0.16,
    leftArmRot: -s * 0.22,
    rightArmRot: s * 0.22,
    torsoBobY: Math.abs(c) * -4.5,
    headTilt: s * 0.06,
  };
}

const gradCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

function getGradMap(ctx: CanvasRenderingContext2D): Map<string, CanvasGradient> {
  let m = gradCache.get(ctx);
  if (!m) {
    m = new Map<string, CanvasGradient>();
    gradCache.set(ctx, m);
  }
  return m;
}

export function makeCylGrad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  w: number,
  highlight: string,
  mid: string,
  shadow: string
): CanvasGradient {
  const m = getGradMap(ctx);
  const key = `c|${cx}|${w}|${highlight}|${mid}|${shadow}`;
  let g = m.get(key);
  if (!g) {
    g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, shadow);
    g.addColorStop(0.28, highlight);
    g.addColorStop(0.65, mid);
    g.addColorStop(1, shadow);
    if (m.size > 400) m.clear();
    m.set(key, g);
  }
  return g;
}

export function makeSphereGrad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  highlight: string,
  mid: string,
  shadow: string
): CanvasGradient {
  const m = getGradMap(ctx);
  const key = `s|${cx}|${cy}|${r}|${highlight}|${mid}|${shadow}`;
  let g = m.get(key);
  if (!g) {
    g = ctx.createRadialGradient(
      cx - r * 0.3,
      cy - r * 0.35,
      r * 0.08,
      cx,
      cy,
      r * 1.08
    );
    g.addColorStop(0, highlight);
    g.addColorStop(0.5, mid);
    g.addColorStop(1, shadow);
    if (m.size > 400) m.clear();
    m.set(key, g);
  }
  return g;
}

function drawPlasticHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 0.22
): void {
  ctx.save();
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEndoJoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = makeCylGrad(ctx, x, w, '#71717a', '#3f3f46', '#18181b');
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  // Piston ribs
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x - w * 0.22, y - h / 2 + 2, w * 0.16, h - 4);
  ctx.restore();
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  irisColor: string,
  nightEyes: boolean,
  pinprickColor = '#ffffff'
): void {
  ctx.save();
  // Deep socket ambient occlusion shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();

  if (nightEyes) {
    const sock = ctx.createRadialGradient(x, y, 1, x, y, radius);
    sock.addColorStop(0, '#141418');
    sock.addColorStop(1, '#030305');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Glowing pinprick optical sensor
    ctx.fillStyle = pinprickColor;
    ctx.shadowColor = pinprickColor;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.6, radius * 0.25), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    const sclera = makeSphereGrad(ctx, x, y, radius, '#ffffff', '#d4d4d8', '#71717a');
    ctx.fillStyle = sclera;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAnimatronic(
  ctx: CanvasRenderingContext2D,
  id: AnimatronicId,
  opts: DrawAnimatronicOptions
): void {
  const {
    x,
    y,
    scale = 1,
    pose = 'room',
    nightEyes = true,
    alpha = 1,
    time = 0,
    walkPhase = time * 1.4,
    isMoving = false,
    silhouetteOnly = false,
  } = opts;

  const swing = getLimbSwing(walkPhase, isMoving);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + swing.torsoBobY);
  ctx.scale(scale, scale);

  if (silhouetteOnly) {
    ctx.filter = 'brightness(0.11) contrast(1.45)';
  }

  switch (id) {
    case AnimatronicId.TOY_FREDDY:
      drawToyFreddy(ctx, pose, nightEyes, swing);
      break;
    case AnimatronicId.TOY_BONNIE:
      drawToyBonnie(ctx, pose, nightEyes, swing);
      break;
    case AnimatronicId.TOY_CHICA:
      drawToyChica(ctx, pose, nightEyes, swing);
      break;
    case AnimatronicId.MANGLE:
      drawMangle(ctx, pose, nightEyes, time, swing);
      break;
    case AnimatronicId.BALLOON_BOY:
      drawBalloonBoy(ctx, pose, swing);
      break;
    case AnimatronicId.WITHERED_FREDDY:
      drawWitheredFreddy(ctx, pose, swing);
      break;
    case AnimatronicId.WITHERED_BONNIE:
      drawWitheredBonnie(ctx, pose, swing);
      break;
    case AnimatronicId.WITHERED_CHICA:
      drawWitheredChica(ctx, pose, swing);
      break;
    case AnimatronicId.WITHERED_FOXY:
      drawWitheredFoxy(ctx, pose, swing);
      break;
    case AnimatronicId.PUPPET:
      drawPuppet(ctx, pose, time);
      break;
    case AnimatronicId.GOLDEN_FREDDY:
      drawGoldenFreddy(ctx, pose, time);
      break;
  }

  ctx.restore();
}

function drawArticulatedLeg(
  ctx: CanvasRenderingContext2D,
  x: number,
  yOffset: number,
  rot: number,
  w: number,
  hi: string,
  mid: string,
  sh: string,
  footColor: string
): void {
  ctx.save();
  ctx.translate(x, 42 + yOffset);
  ctx.rotate(rot);
  // Thigh & shin with knee endo joint
  ctx.fillStyle = makeCylGrad(ctx, 0, w, hi, mid, sh);
  ctx.beginPath();
  ctx.roundRect(-w / 2, 0, w, 26, 7);
  ctx.roundRect(-w / 2 + 1, 30, w - 2, 24, 7);
  ctx.fill();
  drawEndoJoint(ctx, 0, 28, w * 0.56, 12);
  drawEndoJoint(ctx, 0, 54, w * 0.56, 10);
  // Foot
  ctx.fillStyle = makeCylGrad(ctx, 0, w + 6, mid, footColor, '#18100c');
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 4, 56, w + 8, 18, 7);
  ctx.fill();
  ctx.restore();
}

function drawToyFreddy(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  nightEyes: boolean,
  swing: LimbSwing
): void {
  const isVent = pose === 'vent';
  if (!isVent) {
    drawArticulatedLeg(ctx, -22, swing.leftLegY, swing.leftLegRot, 24, '#a16236', '#7c4523', '#3b1f0d', '#5c3216');
    drawArticulatedLeg(ctx, 22, swing.rightLegY, swing.rightLegRot, 24, '#a16236', '#7c4523', '#3b1f0d', '#5c3216');

    drawEndoJoint(ctx, -38, -28, 18, 28);
    drawEndoJoint(ctx, 38, -28, 18, 28);

    // Arms with swing
    ctx.save();
    ctx.translate(-50, -40);
    ctx.rotate(swing.leftArmRot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 24, '#a16236', '#7c4523', '#3b1f0d');
    ctx.beginPath();
    ctx.roundRect(-12, 0, 24, 72, 12);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(50, -40);
    ctx.rotate(swing.rightArmRot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 24, '#a16236', '#7c4523', '#3b1f0d');
    ctx.beginPath();
    ctx.roundRect(-12, 0, 24, 72, 12);
    ctx.fill();
    ctx.restore();

    // Rounded glossy 3D torso
    ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 56, '#b46f3f', '#8b4e27', '#3c1e0c');
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = makeSphereGrad(ctx, 0, 6, 40, '#d29362', '#b47443', '#5c3419');
    ctx.beginPath();
    ctx.ellipse(0, 6, 32, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPlasticHighlight(ctx, -16, -24, 14, 24, 0.18);

    // Black buttons & bowtie
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, -10, 4.5, 0, Math.PI * 2);
    ctx.arc(0, 8, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#111113';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-18, -44);
    ctx.lineTo(-18, -24);
    ctx.closePath();
    ctx.moveTo(0, -34);
    ctx.lineTo(18, -44);
    ctx.lineTo(18, -24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -34, 6, 0, Math.PI * 2);
    ctx.fill();

    if (pose === 'stage') {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(46, -15, 7, 36);
      ctx.fillStyle = '#a1a1aa';
      ctx.beginPath();
      ctx.arc(49.5, -18, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const headY = isVent ? 0 : -82;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  // Ears
  ctx.fillStyle = makeSphereGrad(ctx, -36, -30, 15, '#a16236', '#7c4523', '#3b1f0d');
  ctx.beginPath();
  ctx.arc(-36, -30, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = makeSphereGrad(ctx, 36, -30, 15, '#a16236', '#7c4523', '#3b1f0d');
  ctx.beginPath();
  ctx.arc(36, -30, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b47443';
  ctx.beginPath();
  ctx.arc(-36, -30, 8, 0, Math.PI * 2);
  ctx.arc(36, -30, 8, 0, Math.PI * 2);
  ctx.fill();

  // Face shell
  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 44, '#b46f3f', '#8b4e27', '#3c1e0c');
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  drawPlasticHighlight(ctx, -15, -18, 16, 10, 0.22);

  // Snout
  ctx.fillStyle = makeSphereGrad(ctx, 0, 13, 24, '#d29362', '#ba7a49', '#6e4220');
  ctx.beginPath();
  ctx.ellipse(0, 13, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f4f5';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * 6 - 2, 23, 4, 6);
  }
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(0, 5, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red glossy cheeks
  ctx.fillStyle = makeSphereGrad(ctx, -26, 11, 8, '#f87171', '#dc2626', '#7f1d1d');
  ctx.beginPath();
  ctx.arc(-26, 11, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = makeSphereGrad(ctx, 26, 11, 8, '#f87171', '#dc2626', '#7f1d1d');
  ctx.beginPath();
  ctx.arc(26, 11, 8, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, -16, -8, 9, '#38bdf8', nightEyes);
  drawEye(ctx, 16, -8, 9, '#38bdf8', nightEyes);
  ctx.fillStyle = '#5c3116';
  ctx.fillRect(-26, -18, 20, 5);
  ctx.fillRect(6, -18, 20, 5);

  // Top hat
  ctx.fillStyle = '#141417';
  ctx.beginPath();
  ctx.ellipse(0, -34, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = makeCylGrad(ctx, 0, 36, '#3f3f46', '#18181b', '#09090b');
  ctx.fillRect(-18, -62, 36, 28);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-18, -40, 36, 5);
  ctx.restore();
}

function drawToyBonnie(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  nightEyes: boolean,
  swing: LimbSwing
): void {
  const isVent = pose === 'vent';
  if (!isVent) {
    drawArticulatedLeg(ctx, -19, swing.leftLegY, swing.leftLegRot, 22, '#60a5fa', '#2563eb', '#1e3a8a', '#1d4ed8');
    drawArticulatedLeg(ctx, 19, swing.rightLegY, swing.rightLegRot, 22, '#60a5fa', '#2563eb', '#1e3a8a', '#1d4ed8');

    ctx.save();
    ctx.translate(-45, -38);
    ctx.rotate(swing.leftArmRot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 20, '#60a5fa', '#2563eb', '#1e3a8a');
    ctx.beginPath();
    ctx.roundRect(-10, 0, 20, 68, 10);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(45, -38);
    ctx.rotate(swing.rightArmRot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 20, '#60a5fa', '#2563eb', '#1e3a8a');
    ctx.beginPath();
    ctx.roundRect(-10, 0, 20, 68, 10);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 52, '#60a5fa', '#3b82f6', '#1e3a8a');
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = makeSphereGrad(ctx, 0, 6, 36, '#bfdbfe', '#93c5fd', '#2563eb');
    ctx.beginPath();
    ctx.ellipse(0, 6, 26, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPlasticHighlight(ctx, -12, -20, 12, 20, 0.24);

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(-17, -45);
    ctx.lineTo(-17, -27);
    ctx.closePath();
    ctx.moveTo(0, -36);
    ctx.lineTo(17, -45);
    ctx.lineTo(17, -27);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -36, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (pose === 'stage') {
      ctx.save();
      ctx.translate(22, 12);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e4e4e7';
      ctx.fillRect(-3, -44, 6, 38);
      ctx.restore();
    }
  }

  const headY = isVent ? 8 : -82;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  // Ears
  ctx.fillStyle = makeCylGrad(ctx, -18, 15, '#60a5fa', '#3b82f6', '#1e3a8a');
  ctx.beginPath();
  ctx.roundRect(-26, -94, 15, 58, 7);
  ctx.fill();
  ctx.fillStyle = makeCylGrad(ctx, 18, 15, '#60a5fa', '#3b82f6', '#1e3a8a');
  ctx.beginPath();
  ctx.roundRect(11, -94, 15, 58, 7);
  ctx.fill();
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.roundRect(-22, -88, 7, 44, 4);
  ctx.roundRect(15, -88, 7, 44, 4);
  ctx.fill();

  // Head
  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 38, '#60a5fa', '#3b82f6', '#1e3a8a');
  ctx.beginPath();
  ctx.ellipse(0, 0, 37, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  drawPlasticHighlight(ctx, -12, -15, 14, 9, 0.26);

  ctx.fillStyle = makeSphereGrad(ctx, 0, 12, 20, '#dbeafe', '#93c5fd', '#2563eb');
  ctx.beginPath();
  ctx.ellipse(0, 12, 21, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-6, 19, 5, 7);
  ctx.fillRect(1, 19, 5, 7);
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.ellipse(0, 4, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(-24, 10, 7, 0, Math.PI * 2);
  ctx.arc(24, 10, 7, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, -14, -7, 9, '#22c55e', nightEyes);
  drawEye(ctx, 14, -7, 9, '#22c55e', nightEyes);
  ctx.restore();
}

function drawToyChica(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  nightEyes: boolean,
  swing: LimbSwing
): void {
  const isStage = pose === 'stage';
  const isVent = pose === 'vent';

  if (!isVent) {
    drawArticulatedLeg(ctx, -17, swing.leftLegY, swing.leftLegRot, 22, '#fef08a', '#eab308', '#854d0e', '#ea580c');
    drawArticulatedLeg(ctx, 17, swing.rightLegY, swing.rightLegRot, 22, '#fef08a', '#eab308', '#854d0e', '#ea580c');

    // Left arm
    ctx.save();
    ctx.translate(-44, -36);
    ctx.rotate(swing.leftArmRot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 19, '#fef08a', '#eab308', '#854d0e');
    ctx.beginPath();
    ctx.roundRect(-9.5, 0, 19, 64, 9);
    ctx.fill();
    ctx.restore();

    // Right arm extended holding Cupcake
    ctx.save();
    ctx.translate(36, -34);
    ctx.rotate(-0.45 + swing.rightArmRot * 0.4);
    ctx.fillStyle = makeCylGrad(ctx, 9, 18, '#fef08a', '#eab308', '#854d0e');
    ctx.beginPath();
    ctx.roundRect(0, 0, 18, 42, 8);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = makeCylGrad(ctx, 60, 32, '#fef08a', '#eab308', '#a16207');
    ctx.beginPath();
    ctx.roundRect(44, -6, 32, 16, 7);
    ctx.fill();

    // 3D Torso
    ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 48, '#fef08a', '#facc15', '#854d0e');
    ctx.beginPath();
    ctx.ellipse(0, 0, 39, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPlasticHighlight(ctx, -14, -22, 13, 20, 0.25);

    // "LET'S PARTY!" bib
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, -14, 27, 25, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#be185d';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("LET'S", 0, -2);
    ctx.fillText('PARTY!', 0, 6);

    // Pink shorts
    ctx.fillStyle = makeCylGrad(ctx, 0, 64, '#f472b6', '#ec4899', '#9d174d');
    ctx.beginPath();
    ctx.roundRect(-32, 32, 64, 18, 6);
    ctx.fill();
    drawPlasticHighlight(ctx, -14, 38, 12, 4, 0.25);

    // Carl the Cupcake on silver plate
    ctx.fillStyle = '#d4d4d8';
    ctx.beginPath();
    ctx.ellipse(76, -8, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(66, -20, 20, 12);
    ctx.fillStyle = makeSphereGrad(ctx, 76, -20, 12, '#f9a8d4', '#f472b6', '#be185d');
    ctx.beginPath();
    ctx.arc(76, -20, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(72, -23, 2.5, 0, Math.PI * 2);
    ctx.arc(80, -23, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(74.5, -39, 3, 9);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(76, -42, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const headY = isVent ? 6 : -80;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(-4, -40, 5, 11, -0.3, 0, Math.PI * 2);
  ctx.ellipse(5, -40, 5, 11, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 38, '#fef08a', '#facc15', '#854d0e');
  ctx.beginPath();
  ctx.ellipse(0, 0, 37, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  drawPlasticHighlight(ctx, -13, -14, 14, 10, 0.22);

  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(-23, 9, 7, 0, Math.PI * 2);
  ctx.arc(23, 9, 7, 0, Math.PI * 2);
  ctx.fill();

  if (isStage) {
    drawEye(ctx, -14, -7, 8.5, '#3b82f6', false);
    drawEye(ctx, 14, -7, 8.5, '#3b82f6', false);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(12, 6);
    ctx.lineTo(0, 20);
    ctx.closePath();
    ctx.fill();
  } else {
    drawEye(ctx, -14, -7, 9, '#3b82f6', nightEyes, '#e4e4e7');
    drawEye(ctx, 14, -7, 9, '#3b82f6', nightEyes, '#e4e4e7');
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(0, 14, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4d4d8';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * 4 - 1.5, 7, 3, 5);
    }
  }
  ctx.restore();
}

function drawMangle(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  nightEyes: boolean,
  time: number,
  swing: LimbSwing
): void {
  const isCeiling = pose === 'ceiling';
  ctx.save();
  if (isCeiling) {
    ctx.scale(1, -1);
  }
  const twitch = Math.sin(time * 9) * 0.06 + swing.headTilt * 0.5;

  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-55, -55);
  ctx.lineTo(-74, -10);
  ctx.moveTo(0, -10);
  ctx.lineTo(58, -48);
  ctx.lineTo(75, 10);
  ctx.moveTo(0, 15);
  ctx.lineTo(-36, 70 + swing.leftLegY);
  ctx.moveTo(0, 15);
  ctx.lineTo(40, 68 + swing.rightLegY);
  ctx.stroke();

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.quadraticCurveTo(-45, 35, -18, 62);
  ctx.moveTo(22, -8);
  ctx.quadraticCurveTo(48, 25, 20, 56);
  ctx.stroke();

  ctx.save();
  ctx.translate(38, -22);
  ctx.rotate(0.35 + twitch);
  ctx.fillStyle = makeCylGrad(ctx, 0, 28, '#9ca3af', '#6b7280', '#27272a');
  ctx.beginPath();
  ctx.roundRect(-14, -14, 28, 28, 6);
  ctx.fill();
  drawEye(ctx, -5, -4, 4.5, '#eab308', false);
  drawEye(ctx, 5, -4, 4.5, '#000', true, '#ffffff');
  ctx.restore();

  ctx.save();
  ctx.translate(-12, -48);
  ctx.rotate(-0.2 + twitch);
  ctx.fillStyle = '#f4f4f5';
  ctx.beginPath();
  ctx.moveTo(-28, -20);
  ctx.lineTo(-38, -48);
  ctx.lineTo(-10, -28);
  ctx.moveTo(28, -20);
  ctx.lineTo(38, -48);
  ctx.lineTo(10, -28);
  ctx.fill();
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.moveTo(-26, -23);
  ctx.lineTo(-33, -40);
  ctx.lineTo(-14, -27);
  ctx.moveTo(26, -23);
  ctx.lineTo(33, -40);
  ctx.lineTo(14, -27);
  ctx.fill();

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 34, '#ffffff', '#e4e4e7', '#71717a');
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = makeSphereGrad(ctx, 0, 12, 22, '#f9a8d4', '#ec4899', '#831843');
  ctx.beginPath();
  ctx.ellipse(0, 12, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#db2777';
  ctx.beginPath();
  ctx.arc(-21, 6, 6, 0, Math.PI * 2);
  ctx.arc(21, 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(0, 4, 5, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, -13, -7, 8, '#facc15', nightEyes);
  drawEye(ctx, 13, -7, 8, '#000', true, '#ffffff');
  ctx.restore();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(-24, -18);
  ctx.lineTo(-24, -2);
  ctx.closePath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(4, -18);
  ctx.lineTo(4, -2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBalloonBoy(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  swing: LimbSwing
): void {
  const isVent = pose === 'vent';
  if (!isVent) {
    drawArticulatedLeg(ctx, -15, swing.leftLegY, swing.leftLegRot, 18, '#3b82f6', '#1e3a8a', '#0f172a', '#78350f');
    drawArticulatedLeg(ctx, 15, swing.rightLegY, swing.rightLegRot, 18, '#3b82f6', '#1e3a8a', '#0f172a', '#78350f');

    ctx.fillStyle = makeSphereGrad(ctx, 0, 8, 40, '#dc2626', '#b91c1c', '#450a0a');
    ctx.beginPath();
    ctx.ellipse(0, 8, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.ellipse(-15, 8, 13, 38, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 8, 13, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f4f5';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.arc(0, 16, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-48, -14, 16, 42);
    ctx.fillRect(32, -14, 16, 42);

    ctx.strokeStyle = '#d4d4d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-42, 8);
    ctx.lineTo(-54, -56);
    ctx.stroke();
    ctx.fillStyle = makeSphereGrad(ctx, -56, -78, 25, '#f87171', '#ef4444', '#7f1d1d');
    ctx.beginPath();
    ctx.ellipse(-56, -78, 22, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(-56, -78, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.fillRect(28, -26, 44, 24);
    ctx.strokeRect(28, -26, 44, 24);
    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BALLOONS!', 50, -11);
  }

  const headY = isVent ? 4 : -56;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 31, '#fde68a', '#f5cfa0', '#92400e');
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(-18, 6, 7, 0, Math.PI * 2);
  ctx.arc(18, 6, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.arc(0, 12, 13, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-10, 12, 20, 4);

  drawEye(ctx, -12, -6, 6.5, '#2563eb', false);
  drawEye(ctx, 12, -6, 6.5, '#2563eb', false);

  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(0, 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, -14, 29, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.ellipse(0, -14, 13, 18, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-18, -38, 36, 4);
  ctx.fillStyle = '#52525b';
  ctx.fillRect(-2, -36, 4, 8);
  ctx.restore();
}

function drawWitheredFreddy(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  swing: LimbSwing
): void {
  drawArticulatedLeg(ctx, -23, swing.leftLegY, swing.leftLegRot, 26, '#854d27', '#5c3317', '#261308', '#4a2811');
  drawArticulatedLeg(ctx, 23, swing.rightLegY, swing.rightLegRot, 26, '#854d27', '#5c3317', '#261308', '#4a2811');

  drawEndoJoint(ctx, -46, -34, 20, 32);
  drawEndoJoint(ctx, 46, -34, 20, 32);

  ctx.save();
  ctx.translate(-59, -48);
  ctx.rotate(swing.leftArmRot);
  ctx.fillStyle = makeCylGrad(ctx, 0, 26, '#854d27', '#5c3317', '#261308');
  ctx.beginPath();
  ctx.roundRect(-13, 0, 26, 84, 10);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(59, -48);
  ctx.rotate(swing.rightArmRot);
  ctx.fillStyle = makeCylGrad(ctx, 0, 26, '#854d27', '#5c3317', '#261308');
  ctx.beginPath();
  ctx.roundRect(-13, 0, 26, 84, 10);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 62, '#8b532b', '#6b3b1b', '#2b1608');
  ctx.beginPath();
  ctx.roundRect(-52, -54, 104, 118, 26);
  ctx.fill();
  ctx.fillStyle = makeSphereGrad(ctx, 0, 6, 42, '#b07246', '#925a32', '#472814');
  ctx.beginPath();
  ctx.ellipse(0, 6, 35, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.fillRect(-34, -22, 16, 10);
  ctx.fillRect(18, 12, 18, 11);
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-34, -17);
  ctx.lineTo(-18, -17);
  ctx.stroke();

  ctx.fillStyle = '#111113';
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(-20, -48);
  ctx.lineTo(-20, -28);
  ctx.closePath();
  ctx.moveTo(0, -38);
  ctx.lineTo(20, -48);
  ctx.lineTo(20, -28);
  ctx.closePath();
  ctx.fill();

  const headY = pose === 'office' ? -92 : -90;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  ctx.fillStyle = '#5c3317';
  ctx.beginPath();
  ctx.arc(-40, -32, 16, 0, Math.PI * 2);
  ctx.arc(40, -32, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 46, '#8b532b', '#6b3b1b', '#2b1608');
  ctx.beginPath();
  ctx.roundRect(-45, -38, 90, 74, 20);
  ctx.fill();

  ctx.fillStyle = '#8b532b';
  ctx.beginPath();
  ctx.roundRect(-34, 12, 68, 30, 10);
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-26, 17, 52, 14);
  ctx.fillStyle = '#d4d4d8';
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 7 - 2, 24, 4, 7);
  }

  ctx.fillStyle = '#925a32';
  ctx.beginPath();
  ctx.ellipse(0, 7, 28, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111113';
  ctx.beginPath();
  ctx.ellipse(0, -1, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, -18, -14, 9.5, '#000', true, '#e4e4e7');
  drawEye(ctx, 18, -14, 9.5, '#000', true, '#e4e4e7');

  ctx.fillStyle = '#141417';
  ctx.beginPath();
  ctx.ellipse(0, -38, 32, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-19, -68, 38, 30);
  ctx.restore();
}

function drawWitheredBonnie(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  swing: LimbSwing
): void {
  const isVent = pose === 'vent';
  if (!isVent) {
    drawArticulatedLeg(ctx, -22, swing.leftLegY, swing.leftLegRot, 24, '#4f46e5', '#312e81', '#17153b', '#1e1b4b');
    drawArticulatedLeg(ctx, 22, swing.rightLegY, swing.rightLegRot, 24, '#4f46e5', '#312e81', '#17153b', '#1e1b4b');

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, -38);
    ctx.quadraticCurveTo(-62, -10, -48, 22);
    ctx.moveTo(-40, -34);
    ctx.quadraticCurveTo(-70, -18, -56, 14);
    ctx.stroke();

    ctx.save();
    ctx.translate(54, -44);
    ctx.rotate(swing.rightArmRot);
    ctx.fillStyle = makeCylGrad(ctx, 0, 24, '#4f46e5', '#3730a3', '#17153b');
    ctx.beginPath();
    ctx.roundRect(-12, 0, 24, 78, 10);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 56, '#4338ca', '#312e81', '#141236');
    ctx.beginPath();
    ctx.roundRect(-46, -50, 92, 108, 22);
    ctx.fill();
    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.ellipse(0, 8, 30, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-18, -14, 24, 28);
    drawEndoJoint(ctx, -6, 0, 14, 22);

    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(-18, -46);
    ctx.lineTo(-18, -26);
    ctx.closePath();
    ctx.moveTo(0, -36);
    ctx.lineTo(18, -46);
    ctx.lineTo(18, -26);
    ctx.closePath();
    ctx.fill();
  }

  const headY = isVent ? 10 : -86;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  ctx.fillStyle = '#312e81';
  ctx.beginPath();
  ctx.roundRect(-28, -92, 16, 56, 7);
  ctx.fill();
  ctx.save();
  ctx.translate(20, -38);
  ctx.rotate(0.45);
  ctx.fillRect(-8, -50, 16, 50);
  ctx.restore();

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 40, '#4338ca', '#312e81', '#141236');
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#070709';
  ctx.beginPath();
  ctx.roundRect(-30, -28, 60, 46, 10);
  ctx.fill();

  drawEndoJoint(ctx, 0, -4, 34, 26);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-22, -22);
  ctx.lineTo(-12, 8);
  ctx.moveTo(20, -20);
  ctx.lineTo(14, 10);
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(-12, -10, 4, 0, Math.PI * 2);
  ctx.arc(12, -10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#3730a3';
  ctx.beginPath();
  ctx.roundRect(-30, 16, 60, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#d4d4d8';
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 7 - 2, 10, 4, 8);
  }
  ctx.restore();
}

function drawWitheredChica(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  swing: LimbSwing
): void {
  const isVent = pose === 'vent';
  if (!isVent) {
    drawArticulatedLeg(ctx, -20, swing.leftLegY, swing.leftLegRot, 24, '#eab308', '#a16207', '#422006', '#c2410c');
    drawArticulatedLeg(ctx, 20, swing.rightLegY, swing.rightLegRot, 24, '#eab308', '#a16207', '#422006', '#c2410c');

    ctx.fillStyle = '#a16207';
    ctx.save();
    ctx.translate(-48, -32);
    ctx.rotate(0.5 + swing.leftArmRot * 0.35);
    ctx.fillRect(-12, 0, 22, 62);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, 62);
    ctx.lineTo(-10, 78);
    ctx.moveTo(4, 62);
    ctx.lineTo(10, 76);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(48, -32);
    ctx.rotate(-0.5 + swing.rightArmRot * 0.35);
    ctx.fillRect(-10, 0, 22, 62);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, 62);
    ctx.lineTo(-8, 76);
    ctx.moveTo(4, 62);
    ctx.lineTo(8, 78);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = makeSphereGrad(ctx, 0, 4, 52, '#eab308', '#ca8a04', '#523404');
    ctx.beginPath();
    ctx.ellipse(0, 4, 46, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d6d3d1';
    ctx.beginPath();
    ctx.ellipse(0, -14, 30, 24, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const headY = isVent ? 0 : -84;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 39, '#eab308', '#ca8a04', '#523404');
  ctx.beginPath();
  ctx.ellipse(0, 0, 39, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.roundRect(-20, 2, 40, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#c2410c';
  ctx.beginPath();
  ctx.moveTo(-22, 4);
  ctx.lineTo(22, 4);
  ctx.lineTo(0, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.roundRect(-22, 28, 44, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#e5e7eb';
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 5 - 1.5, 5, 3, 7);
    ctx.fillRect(i * 5 - 1.5, 23, 3, 7);
  }

  drawEye(ctx, -16, -12, 10, '#db2777', false);
  drawEye(ctx, 16, -12, 10, '#db2777', false);
  ctx.restore();
}

function drawWitheredFoxy(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  swing: LimbSwing
): void {
  // Exposed endoskeleton legs with animated stride
  ctx.save();
  ctx.translate(-18, 46 + swing.leftLegY);
  ctx.rotate(swing.leftLegRot);
  drawEndoJoint(ctx, 0, 25, 16, 50);
  drawEndoJoint(ctx, 0, 56, 26, 14);
  ctx.restore();

  ctx.save();
  ctx.translate(18, 46 + swing.rightLegY);
  ctx.rotate(swing.rightLegRot);
  drawEndoJoint(ctx, 0, 25, 16, 50);
  drawEndoJoint(ctx, 0, 56, 26, 14);
  ctx.restore();

  // Torn crimson torso
  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 52, '#b91c1c', '#7f1d1d', '#330808');
  ctx.beginPath();
  ctx.roundRect(-40, -48, 80, 102, 18);
  ctx.fill();
  ctx.fillStyle = '#0c0c0f';
  ctx.beginPath();
  ctx.ellipse(0, 4, 24, 32, 0.2, 0, Math.PI * 2);
  ctx.fill();
  drawEndoJoint(ctx, 0, 4, 26, 42);

  // Left arm + Right hook arm
  ctx.save();
  ctx.translate(-49, -40);
  ctx.rotate(swing.leftArmRot);
  ctx.fillStyle = makeCylGrad(ctx, 0, 18, '#b91c1c', '#7f1d1d', '#330808');
  ctx.fillRect(-9, 0, 18, 66);
  ctx.restore();

  ctx.save();
  ctx.translate(50, -38);
  ctx.rotate(swing.rightArmRot);
  drawEndoJoint(ctx, 0, 14, 14, 42);
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(4, 54, 16, 0.2, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();

  const headY = pose === 'hall_near' ? -92 : -88;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(swing.headTilt);

  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(-30, -22);
  ctx.lineTo(-42, -58);
  ctx.lineTo(-10, -32);
  ctx.moveTo(30, -22);
  ctx.lineTo(42, -58);
  ctx.lineTo(10, -32);
  ctx.fill();

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 44, '#dc2626', '#991b1b', '#450a0a');
  ctx.beginPath();
  ctx.moveTo(-46, 4);
  ctx.lineTo(-34, -32);
  ctx.lineTo(34, -32);
  ctx.lineTo(46, 4);
  ctx.lineTo(24, 26);
  ctx.lineTo(-24, 26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.roundRect(-20, -2, 40, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-16, 18, 32, 18);
  ctx.fillStyle = '#f4f4f5';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6 - 2, 18);
    ctx.lineTo(i * 6 + 2, 18);
    ctx.lineTo(i * 6, 26);
    ctx.fill();
  }
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(0, 2, 6, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, -16, -12, 8.5, '#f59e0b', false);
  drawEye(ctx, 16, -12, 8.5, '#000', true, '#f59e0b');
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(18, -28, 12, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPuppet(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  time: number
): void {
  const sway = Math.sin(time * 2.5) * 4;
  ctx.save();
  ctx.translate(sway, 0);

  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-14, -44);
  ctx.lineTo(-48, 22);
  ctx.lineTo(-34, 72);
  ctx.moveTo(14, -44);
  ctx.lineTo(48, 22);
  ctx.lineTo(34, 72);
  ctx.stroke();

  ctx.strokeStyle = '#e4e4e7';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-24 - i * 6, -24 + i * 14);
    ctx.lineTo(-18 - i * 6, -22 + i * 14);
    ctx.moveTo(24 + i * 6, -24 + i * 14);
    ctx.lineTo(18 + i * 6, -22 + i * 14);
    ctx.stroke();
  }

  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.ellipse(0, -4, 18, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f4f5';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(0, -14 + i * 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const headY = pose === 'jumpscare' ? -72 : -84;
  ctx.fillStyle = makeSphereGrad(ctx, 0, headY, 36, '#ffffff', '#e2e8f0', '#94a3b8');
  ctx.beginPath();
  ctx.ellipse(0, headY, 30, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#050507';
  ctx.beginPath();
  ctx.ellipse(-12, headY - 8, 7.5, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(12, headY - 8, 7.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-12, headY - 8, 2.2, 0, Math.PI * 2);
  ctx.arc(12, headY - 8, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(-15, headY + 1, 6, 18);
  ctx.fillRect(9, headY + 1, 6, 18);

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-20, headY + 4, 5.5, 0, Math.PI * 2);
  ctx.arc(20, headY + 4, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, headY + 12, 13, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

function drawGoldenFreddy(
  ctx: CanvasRenderingContext2D,
  pose: AnimatronicPose,
  time: number
): void {
  const slump = pose === 'office' ? 0.16 : 0.08;
  const jitter = Math.sin(time * 35) * 1.2;
  ctx.save();
  ctx.translate(jitter, 0);

  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 58, '#eab308', '#a17c1a', '#422c05');
  ctx.beginPath();
  ctx.roundRect(-52, -40, 104, 108, 24);
  ctx.fill();
  ctx.fillStyle = '#ca9e28';
  ctx.beginPath();
  ctx.ellipse(0, 12, 34, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8c6912';
  ctx.beginPath();
  ctx.roundRect(-72, -26, 24, 80, 10);
  ctx.roundRect(48, -26, 24, 80, 10);
  ctx.fill();

  ctx.fillStyle = '#141417';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(-18, -38);
  ctx.lineTo(-18, -22);
  ctx.closePath();
  ctx.moveTo(0, -30);
  ctx.lineTo(18, -38);
  ctx.lineTo(18, -22);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(0, -78);
  ctx.rotate(slump);
  ctx.fillStyle = '#a17c1a';
  ctx.beginPath();
  ctx.arc(-38, -30, 15, 0, Math.PI * 2);
  ctx.arc(38, -30, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = makeSphereGrad(ctx, 0, 0, 44, '#eab308', '#a17c1a', '#422c05');
  ctx.beginPath();
  ctx.roundRect(-44, -36, 88, 70, 20);
  ctx.fill();
  ctx.fillStyle = '#ca9e28';
  ctx.beginPath();
  ctx.ellipse(0, 10, 27, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.ellipse(0, 2, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, -17, -12, 9.5, '#000', true, '#fafafa');
  drawEye(ctx, 17, -12, 9.5, '#000', true, '#fafafa');

  ctx.fillStyle = '#141417';
  ctx.beginPath();
  ctx.ellipse(0, -36, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-18, -64, 36, 28);
  ctx.restore();

  ctx.restore();
}
