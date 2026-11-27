import { getLimbSwing, makeCylGrad, makeSphereGrad } from '../../game/animatronics';
import { PhantomId } from './fnaf3Types';

export interface DrawSpringtrapOpts {
  x: number;
  y: number;
  scale?: number;
  pose?: 'room' | 'vent' | 'window' | 'door' | 'jumpscare';
  walkPhase?: number;
  isMoving?: boolean;
  alpha?: number;
  time?: number;
}

export function drawSpringtrap(ctx: CanvasRenderingContext2D, opts: DrawSpringtrapOpts): void {
  const scale = opts.scale ?? 1;
  const pose = opts.pose ?? 'room';
  const swing = getLimbSwing(opts.walkPhase ?? 0, Boolean(opts.isMoving));
  const t = opts.time ?? 0;

  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.scale(scale, scale);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  // Ground shadow
  if (pose === 'room' || pose === 'door') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.ellipse(0, 88, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pose === 'vent') {
    // Crawling forward in vent duct
    ctx.translate(0, 12);
    ctx.fillStyle = makeCylGrad(ctx, 0, 74, '#6d7738', '#464f21', '#1a200b');
    ctx.beginPath();
    ctx.roundRect(-34, -22, 68, 46, 14);
    ctx.fill();
    // Shoulders & torn chest wires
    ctx.strokeStyle = '#7e2520';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.quadraticCurveTo(-4, 22, 12, 16);
    ctx.stroke();
  }

  if (pose !== 'jumpscare' && pose !== 'vent') {
    ctx.translate(0, swing.torsoBobY);

    // Legs
    [-16, 16].forEach((lx, idx) => {
      const ly = idx === 0 ? swing.leftLegY : swing.rightLegY;
      const rot = idx === 0 ? swing.leftLegRot : swing.rightLegRot;
      ctx.save();
      ctx.translate(lx, 24 + ly);
      ctx.rotate(rot);
      ctx.fillStyle = makeCylGrad(ctx, 0, 20, '#6a7234', '#40481d', '#161b09');
      ctx.fillRect(-9, 0, 18, 58);
      // Missing suit shin expose metal & red cords
      if (idx === 1) {
        ctx.fillStyle = '#2b2d30';
        ctx.fillRect(-5, 22, 10, 22);
        ctx.strokeStyle = '#681e1c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-3, 22);
        ctx.lineTo(4, 42);
        ctx.stroke();
      }
      ctx.fillStyle = '#2e3315';
      ctx.beginPath();
      ctx.ellipse(0, 60, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Arms
    [-33, 33].forEach((ax, idx) => {
      const rot = idx === 0 ? swing.leftArmRot : swing.rightArmRot;
      ctx.save();
      ctx.translate(ax, -18);
      ctx.rotate(rot);
      ctx.fillStyle = makeCylGrad(ctx, 0, 16, '#6f7736', '#454c21', '#181c0a');
      ctx.beginPath();
      ctx.roundRect(-8, 0, 16, 48, 6);
      ctx.fill();
      // Torn elbow showing wires
      ctx.fillStyle = '#1b1d1c';
      ctx.fillRect(-7, 22, 14, 7);
      ctx.restore();
    });

    // Decayed Torso
    ctx.fillStyle = makeCylGrad(ctx, 0, 56, '#767e3b', '#495224', '#1a200b');
    ctx.beginPath();
    ctx.roundRect(-27, -26, 54, 56, 12);
    ctx.fill();

    // Chest tears & springlock ribs
    ctx.fillStyle = '#201816';
    ctx.beginPath();
    ctx.ellipse(-6, -2, 11, 14, 0.25, 0, Math.PI * 2);
    ctx.ellipse(10, 11, 9, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c1e1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(4, 16);
    ctx.moveTo(8, -14);
    ctx.lineTo(-2, 18);
    ctx.stroke();

    // Button
    ctx.fillStyle = '#111214';
    ctx.beginPath();
    ctx.arc(0, -14, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  const headY = pose === 'jumpscare' ? 12 : pose === 'vent' ? -14 : -50;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(pose === 'jumpscare' ? Math.sin(t * 28) * 0.08 : swing.headTilt - 0.06);

  // Ears (Right ear broken/half missing)
  ctx.save();
  ctx.translate(-14, -26);
  ctx.rotate(-0.18);
  ctx.fillStyle = makeCylGrad(ctx, 0, 12, '#737b38', '#42491f', '#181c0b');
  ctx.beginPath();
  ctx.roundRect(-6, -28, 12, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#1b1d12';
  ctx.fillRect(-3, -23, 6, 18);
  ctx.restore();

  ctx.save();
  ctx.translate(14, -25);
  ctx.rotate(0.24);
  ctx.fillStyle = makeCylGrad(ctx, 0, 12, '#697133', '#3b421b', '#141809');
  ctx.beginPath();
  ctx.roundRect(-6, -15, 12, 15, 4);
  ctx.fill();
  // Exposed ear wire
  ctx.strokeStyle = '#6d7076';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(4, -24);
  ctx.stroke();
  ctx.restore();

  // Skull/Cranium
  ctx.fillStyle = makeSphereGrad(ctx, -4, -6, 36, '#848c43', '#4c5425', '#191d0c');
  ctx.beginPath();
  ctx.ellipse(0, 0, 27, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Snout + Permanent eerie wide smile
  ctx.fillStyle = makeSphereGrad(ctx, 0, 8, 22, '#8b914c', '#545b2b', '#222710');
  ctx.beginPath();
  ctx.ellipse(0, 9, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark mouth slit + jagged suit teeth
  ctx.fillStyle = '#120b0a';
  ctx.beginPath();
  ctx.roundRect(-14, 11, 28, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#c5be96';
  for (let tx = -12; tx <= 10; tx += 5.5) {
    ctx.fillRect(tx, 11.5, 4, 4);
    ctx.fillRect(tx + 0.5, 16.5, 4, 4);
  }

  // Nose
  ctx.fillStyle = '#121312';
  ctx.beginPath();
  ctx.ellipse(0, 3, 5.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep eye sockets + metallic pinpoint eyes
  [-10, 10].forEach((ex) => {
    ctx.fillStyle = '#070807';
    ctx.beginPath();
    ctx.ellipse(ex, -5, 7.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing silvery-grey irises
    ctx.fillStyle = '#d4ded0';
    ctx.beginPath();
    ctx.arc(ex, -5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#050605';
    ctx.beginPath();
    ctx.arc(ex, -5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Decay cracks across face
  ctx.strokeStyle = 'rgba(14, 16, 8, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.lineTo(-9, -9);
  ctx.moveTo(15, -18);
  ctx.lineTo(11, -7);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

export function drawPhantom(
  ctx: CanvasRenderingContext2D,
  id: PhantomId,
  x: number,
  y: number,
  scale = 1,
  time = 0,
  alpha = 0.85
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // Burnt charred body silhouette
  const bodyGrad = makeCylGrad(ctx, 0, 56, '#4b5038', '#222619', '#090b07');
  ctx.fillStyle = bodyGrad;

  if (id === PhantomId.PHANTOM_BB) {
    // Round BB head + hat
    ctx.beginPath();
    ctx.ellipse(0, 22, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -18, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#151812';
    ctx.beginPath();
    ctx.arc(0, -35, 14, Math.PI, 0);
    ctx.fill();
  } else if (id === PhantomId.PHANTOM_PUPPET) {
    // Tall thin Puppet figure
    ctx.beginPath();
    ctx.roundRect(-14, -18, 28, 72, 8);
    ctx.fill();
    ctx.fillStyle = '#383d2c';
    ctx.beginPath();
    ctx.ellipse(0, -42, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tear streaks
    ctx.fillStyle = '#0c0d09';
    ctx.fillRect(-10, -38, 4, 18);
    ctx.fillRect(6, -38, 4, 18);
  } else {
    // Freddy / Foxy / Chica / Mangle charred upper frame
    ctx.beginPath();
    ctx.roundRect(-26, -16, 52, 62, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -40, 24, 0, Math.PI * 2);
    ctx.fill();

    if (id === PhantomId.PHANTOM_FREDDY) {
      // Top hat & ears
      ctx.fillStyle = '#14170f';
      ctx.fillRect(-13, -76, 26, 16);
      ctx.fillRect(-18, -62, 36, 4);
      ctx.beginPath();
      ctx.arc(-20, -58, 7, 0, Math.PI * 2);
      ctx.arc(20, -58, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === PhantomId.PHANTOM_FOXY || id === PhantomId.PHANTOM_MANGLE) {
      // Pointed ears & long muzzle
      ctx.beginPath();
      ctx.moveTo(-22, -55);
      ctx.lineTo(-14, -74);
      ctx.lineTo(-6, -57);
      ctx.moveTo(22, -55);
      ctx.lineTo(14, -74);
      ctx.lineTo(6, -57);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -30, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === PhantomId.PHANTOM_CHICA) {
      // Head tuft & beak
      ctx.beginPath();
      ctx.moveTo(-4, -63);
      ctx.lineTo(0, -76);
      ctx.lineTo(5, -62);
      ctx.fill();
      ctx.fillStyle = '#2d3121';
      ctx.beginPath();
      ctx.ellipse(0, -31, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Charred horizontal watermelon-like burn stripes
  ctx.fillStyle = 'rgba(8, 10, 6, 0.52)';
  for (let sy = -58; sy <= 48; sy += 9) {
    ctx.fillRect(-26, sy + ((Math.sin(time * 7 + sy) * 1.2) | 0), 52, 3);
  }

  // Signature Phantom glowing pinpoint eyes
  const eyeY = id === PhantomId.PHANTOM_BB ? -22 : -44;
  [-9, 9].forEach((ex) => {
    ctx.fillStyle = '#050604';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef5cf';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}
