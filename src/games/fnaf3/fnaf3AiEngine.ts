import { soundEngine } from '../../game/audio';
import {
  FNAF3_CAM_DISTANCE,
  FNAF3_CAM_NEIGHBORS,
  FNAF3_NIGHT_CONFIGS,
  FNAF3_VENTS,
  FNAF3_VENT_ORDER,
} from './fnaf3Constants';
import {
  Fnaf3CamId,
  Fnaf3Snapshot,
  Fnaf3VentId,
  PhantomId,
  RebootTarget,
  SpringtrapState,
} from './fnaf3Types';

export interface CreateFnaf3Params {
  nightNumber: number;
  nightDurationSec: number;
}

// Track active BFS pathing toward the most recent audio lure
const lureTargetBySnapshot = new WeakMap<Fnaf3Snapshot, { cam: Fnaf3CamId; ttl: number }>();

function getBfsDistanceAndFirstStep(
  from: Fnaf3CamId,
  target: Fnaf3CamId
): { dist: number; nextStep: Fnaf3CamId } {
  if (from === target) return { dist: 0, nextStep: from };
  const visited = new Set<Fnaf3CamId>([from]);
  const queue: { cam: Fnaf3CamId; firstStep: Fnaf3CamId; dist: number }[] = [];

  for (const nb of FNAF3_CAM_NEIGHBORS[from]) {
    visited.add(nb);
    queue.push({ cam: nb, firstStep: nb, dist: 1 });
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.cam === target) {
      return { dist: cur.dist, nextStep: cur.firstStep };
    }
    for (const nb of FNAF3_CAM_NEIGHBORS[cur.cam]) {
      if (!visited.has(nb)) {
        visited.add(nb);
        queue.push({ cam: nb, firstStep: cur.firstStep, dist: cur.dist + 1 });
      }
    }
  }
  return { dist: 99, nextStep: from };
}

export function createFnaf3Snapshot(params: CreateFnaf3Params): Fnaf3Snapshot {
  const cfg = FNAF3_NIGHT_CONFIGS[Math.min(6, Math.max(1, params.nightNumber))];
  // Start in CAM 09 (or CAM 10) so player finds him quickly and sees him move toward CAM 08 / vents!
  const startCam = Fnaf3CamId.CAM_09;

  return {
    nightNumber: params.nightNumber,
    elapsedSec: 0,
    nightDurationSec: params.nightDurationSec,
    currentHour: 0,
    monitorOpen: false,
    monitorTransition: 0,
    selectedCam: Fnaf3CamId.CAM_09,
    selectedVent: Fnaf3VentId.VENT_A,
    mapMode: 'CAM',
    cameraStaticBurst: 0,
    sealedVent: null,
    audioCooldown: 0,
    audioPulseCam: null,
    audioPulseTimer: 0,
    maintenanceOpen: false,
    maintenanceTransition: 0,
    systems: {
      audio: 'ONLINE',
      camera: 'ONLINE',
      ventilation: 'ONLINE',
    },
    rebootTarget: null,
    rebootProgress: 0,
    cameraUsesSinceError: 0,
    audioUsesSinceError: 0,
    ventErrorTimer: 0,
    ventBlackout: 0,
    springtrap: {
      aiLevel: cfg.springtrapAI,
      state: SpringtrapState.MOVING,
      location: startCam,
      prevLocation: startCam,
      moveTransition: 1,
      walkPhase: 0,
      moveTimer: 2.2, // moves promptly soon after night starts
      moveInterval: Math.max(2.4, 5.5 - cfg.springtrapAI * 0.16),
      attackTimer: 0,
      ventBlockedTimer: 0,
      audioUsesLeft: 5,
    },
    hallwayFreddyTimer: 0,
    hallwayFreddyPos: 0,
    officePhantom: null,
    officePhantomTimer: 0,
    foxyReadyInOffice: false,
    camPhantom: null,
    jumpscareAttacker: null,
    jumpscareTimer: 0,
    panOffset: 0,
    fanAngle: 0,
    warningText: null,
  };
}

export function triggerAudioLure(snap: Fnaf3Snapshot, camId: Fnaf3CamId): boolean {
  if (snap.systems.audio !== 'ONLINE' || snap.audioCooldown > 0) {
    return false;
  }

  soundEngine.playAudioLure();
  snap.audioCooldown = 4.2;
  snap.audioPulseCam = camId;
  snap.audioPulseTimer = 3.5;
  snap.audioUsesSinceError += 1;

  // Audio device wears out after 4-5 uses depending on night
  const threshold = snap.nightNumber >= 4 ? 4 : 5;
  if (snap.audioUsesSinceError >= threshold) {
    snap.systems.audio = 'ERROR';
    snap.audioUsesSinceError = 0;
    soundEngine.playSystemErrorBeep();
  }

  const sp = snap.springtrap;
  if (sp.aiLevel <= 0) return true;

  // Audio lure attracts Springtrap unless he is deep inside an un-sealed vent duct crawling to the door
  if (sp.state === SpringtrapState.VENT_CRAWLING && sp.moveTimer > 2.2) {
    return true;
  }

  // Always remember this sound source so his upcoming steps gravitate to camId
  lureTargetBySnapshot.set(snap, { cam: camId, ttl: 8.5 });

  const spLoc = sp.location;

  // If he is outside the office window or doorway, any sound in CAM 01..04 lures him straight back out!
  if (spLoc === 'OFFICE_WINDOW' || spLoc === 'OFFICE_DOOR') {
    if (
      camId === Fnaf3CamId.CAM_01 ||
      camId === Fnaf3CamId.CAM_02 ||
      camId === Fnaf3CamId.CAM_03 ||
      camId === Fnaf3CamId.CAM_04
    ) {
      sp.prevLocation = sp.location;
      sp.location = camId;
      sp.moveTransition = 0;
      sp.state = SpringtrapState.AUDIO_LURED;
      sp.attackTimer = 0;
      sp.moveTimer = -1.2;
      soundEngine.playFootstep();
    }
    return true;
  }

  // If Springtrap is just entering a vent, a sound in its adjacent room pulls him back out
  if (spLoc in FNAF3_VENTS) {
    const origin = FNAF3_VENTS[spLoc as Fnaf3VentId].connectsFrom;
    if (camId === origin || FNAF3_CAM_NEIGHBORS[origin].includes(camId)) {
      sp.prevLocation = spLoc;
      sp.location = camId;
      sp.moveTransition = 0;
      sp.state = SpringtrapState.AUDIO_LURED;
      sp.moveTimer = -1.0;
      soundEngine.playVentMove();
    }
    return true;
  }

  if (spLoc in FNAF3_CAM_NEIGHBORS) {
    const cam = spLoc as Fnaf3CamId;
    const { dist, nextStep } = getBfsDistanceAndFirstStep(cam, camId);

    if (dist === 0) {
      // Already in that room — holds him in place briefly!
      sp.state = SpringtrapState.AUDIO_LURED;
      sp.moveTimer = -2.2;
    } else if (dist === 1) {
      // Adjacent room -> walks right into the lured camera immediately!
      sp.prevLocation = cam;
      sp.location = camId;
      sp.moveTransition = 0;
      sp.state = SpringtrapState.AUDIO_LURED;
      sp.moveTimer = -1.4;
      soundEngine.playFootstep();
    } else if (dist <= 3) {
      // 2-3 rooms away -> steps briskly toward the sound!
      sp.prevLocation = cam;
      sp.location = nextStep;
      sp.moveTransition = 0;
      sp.state = SpringtrapState.AUDIO_LURED;
      sp.moveTimer = 0.8; // quickly takes the follow-up step toward lure!
      soundEngine.playFootstep();
    }
  }

  return true;
}

export function toggleSealVent(snap: Fnaf3Snapshot, ventId: Fnaf3VentId): void {
  if (snap.sealedVent === ventId) {
    snap.sealedVent = null;
    soundEngine.playVentSeal(false);
  } else {
    snap.sealedVent = ventId;
    soundEngine.playVentSeal(true);
  }
}

export function startSystemReboot(snap: Fnaf3Snapshot, target: Exclude<RebootTarget, null>): void {
  if (snap.rebootTarget) return;
  if (target !== 'all' && snap.systems[target] === 'ONLINE') return;
  if (
    target === 'all' &&
    snap.systems.audio === 'ONLINE' &&
    snap.systems.camera === 'ONLINE' &&
    snap.systems.ventilation === 'ONLINE'
  ) {
    return;
  }

  snap.rebootTarget = target;
  snap.rebootProgress = 0;
  if (target === 'all') {
    snap.systems.audio = 'REBOOTING';
    snap.systems.camera = 'REBOOTING';
    snap.systems.ventilation = 'REBOOTING';
  } else {
    snap.systems[target] = 'REBOOTING';
  }
  soundEngine.playClick(640);
}

export interface StepFnaf3Result {
  victory: boolean;
  jumpscareBy: 'SPRINGTRAP' | PhantomId | null;
}

export function stepFnaf3Simulation(
  snap: Fnaf3Snapshot,
  params: { dt: number; targetPan: number }
): StepFnaf3Result {
  const { dt } = params;
  const cfg = FNAF3_NIGHT_CONFIGS[Math.min(6, Math.max(1, snap.nightNumber))];

  // Clock
  snap.elapsedSec += dt;
  snap.currentHour = Math.min(6, Math.floor((snap.elapsedSec / snap.nightDurationSec) * 6));
  if (snap.elapsedSec >= snap.nightDurationSec) {
    return { victory: true, jumpscareBy: null };
  }

  // Pan, fan, UI transitions
  snap.panOffset += (params.targetPan - snap.panOffset) * Math.min(1, dt * 11);
  snap.fanAngle = (snap.fanAngle + dt * (snap.systems.ventilation === 'ONLINE' ? 16 : 3)) % (Math.PI * 2);

  const mTarget = snap.monitorOpen ? 1 : 0;
  snap.monitorTransition += (mTarget - snap.monitorTransition) * Math.min(1, dt * 15);
  const maintTarget = snap.maintenanceOpen ? 1 : 0;
  snap.maintenanceTransition += (maintTarget - snap.maintenanceTransition) * Math.min(1, dt * 15);

  snap.cameraStaticBurst = Math.max(0, snap.cameraStaticBurst - dt * 3.1);
  if (snap.audioCooldown > 0) snap.audioCooldown = Math.max(0, snap.audioCooldown - dt);
  if (snap.audioPulseTimer > 0) {
    snap.audioPulseTimer -= dt;
    if (snap.audioPulseTimer <= 0) snap.audioPulseCam = null;
  }

  // Decay persistent audio attraction target
  const lureTarget = lureTargetBySnapshot.get(snap);
  if (lureTarget) {
    lureTarget.ttl -= dt;
    if (lureTarget.ttl <= 0) lureTargetBySnapshot.delete(snap);
  }

  // Reboot progress
  if (snap.rebootTarget) {
    const duration = snap.rebootTarget === 'all' ? 5.0 : 3.2;
    snap.rebootProgress += dt / duration;
    if (snap.rebootProgress >= 1) {
      snap.rebootProgress = 0;
      if (snap.rebootTarget === 'all') {
        snap.systems.audio = 'ONLINE';
        snap.systems.camera = 'ONLINE';
        snap.systems.ventilation = 'ONLINE';
        snap.ventErrorTimer = 0;
      } else {
        snap.systems[snap.rebootTarget] = 'ONLINE';
        if (snap.rebootTarget === 'ventilation') snap.ventErrorTimer = 0;
      }
      snap.rebootTarget = null;
      soundEngine.playRebootComplete();
    }
  }

  // Ventilation Error blackout pulsing
  if (snap.systems.ventilation === 'ERROR') {
    snap.ventErrorTimer += dt;
    snap.ventBlackout = 0.45 + Math.max(0, Math.sin(snap.elapsedSec * 2.2)) * 0.45;
  } else {
    snap.ventErrorTimer = Math.max(0, snap.ventErrorTimer - dt * 2);
    snap.ventBlackout = Math.max(0, snap.ventBlackout - dt * 1.5);
    if (
      snap.systems.ventilation === 'ONLINE' &&
      snap.nightNumber >= 3 &&
      Math.random() < dt * (0.004 * cfg.phantomActivity)
    ) {
      snap.systems.ventilation = 'ERROR';
      soundEngine.playSystemErrorBeep();
    }
  }

  // Office Phantom Scare Decay
  if (snap.officePhantom) {
    snap.officePhantomTimer -= dt;
    if (snap.officePhantomTimer <= 0) {
      snap.officePhantom = null;
    }
  }

  // Hallway Phantom Freddy walk outside office window
  if (snap.hallwayFreddyTimer > 0) {
    snap.hallwayFreddyTimer -= dt;
    snap.hallwayFreddyPos = Math.min(1, snap.hallwayFreddyPos + dt * 0.16);
    if (
      !snap.monitorOpen &&
      !snap.maintenanceOpen &&
      snap.hallwayFreddyPos > 0.35 &&
      snap.hallwayFreddyPos < 0.85 &&
      snap.hallwayFreddyTimer < 1.2
    ) {
      triggerPhantomScare(snap, PhantomId.PHANTOM_FREDDY);
      snap.hallwayFreddyTimer = 0;
    }
  } else if (
    cfg.phantomActivity > 0 &&
    !snap.monitorOpen &&
    !snap.maintenanceOpen &&
    Math.random() < dt * 0.032 * cfg.phantomActivity
  ) {
    snap.hallwayFreddyTimer = 5.5;
    snap.hallwayFreddyPos = 0;
  }

  // Camera Phantom stare penalty
  if (snap.camPhantom) {
    const viewingThatCam =
      snap.monitorOpen &&
      snap.mapMode === 'CAM' &&
      snap.selectedCam === snap.camPhantom.cam &&
      snap.systems.camera === 'ONLINE';

    if (viewingThatCam) {
      snap.camPhantom.stareTimer += dt;
      if (snap.camPhantom.stareTimer >= 1.15) {
        const id = snap.camPhantom.id;
        snap.camPhantom = null;
        snap.monitorOpen = false;
        triggerPhantomScare(snap, id);
      }
    } else {
      snap.camPhantom = null;
    }
  } else if (
    cfg.phantomActivity > 0 &&
    snap.monitorOpen &&
    snap.mapMode === 'CAM' &&
    snap.systems.camera === 'ONLINE' &&
    Math.random() < dt * 0.14 * cfg.phantomActivity
  ) {
    let pId: PhantomId | null = null;
    if (snap.selectedCam === Fnaf3CamId.CAM_05) pId = PhantomId.PHANTOM_CHICA;
    else if (snap.selectedCam === Fnaf3CamId.CAM_04) pId = PhantomId.PHANTOM_MANGLE;
    else if (snap.selectedCam === Fnaf3CamId.CAM_08) pId = PhantomId.PHANTOM_PUPPET;
    else if (Math.random() < 0.45) pId = PhantomId.PHANTOM_BB;

    if (pId) {
      snap.camPhantom = { id: pId, cam: snap.selectedCam, stareTimer: 0 };
    }
  }

  // Phantom Foxy waiting on far left when monitor closes
  if (snap.foxyReadyInOffice && !snap.monitorOpen && snap.panOffset < -0.45) {
    snap.foxyReadyInOffice = false;
    triggerPhantomScare(snap, PhantomId.PHANTOM_FOXY);
  }

  // Springtrap AI
  const sp = snap.springtrap;
  sp.walkPhase += dt * (sp.state === SpringtrapState.IDLE ? 2.4 : 6.0);
  if (sp.moveTransition < 1) {
    sp.moveTransition = Math.min(1, sp.moveTransition + dt * 1.45);
  }

  if (sp.aiLevel > 0) {
    const timeBonus = Math.min(5, snap.currentHour);
    const effectiveAI = Math.min(20, sp.aiLevel + timeBonus);
    sp.moveInterval = Math.max(2.3, 5.2 - effectiveAI * 0.14);

    if (sp.location === 'OFFICE_WINDOW' || sp.location === 'OFFICE_DOOR') {
      sp.state = SpringtrapState.OFFICE_ATTACK;
      sp.attackTimer += dt;
      const threshold = snap.monitorOpen || snap.maintenanceOpen ? 3.4 : 6.4;
      if (sp.attackTimer >= threshold) {
        snap.jumpscareAttacker = 'SPRINGTRAP';
        snap.jumpscareTimer = 0;
        return { victory: false, jumpscareBy: 'SPRINGTRAP' };
      }
    } else if (sp.location in FNAF3_VENTS) {
      const ventId = sp.location as Fnaf3VentId;
      if (snap.sealedVent === ventId) {
        sp.state = SpringtrapState.VENT_SEALED;
        sp.ventBlockedTimer += dt;
        if (sp.ventBlockedTimer >= 1.5) {
          const originCam = FNAF3_VENTS[ventId].connectsFrom;
          sp.prevLocation = ventId;
          sp.location = originCam;
          sp.moveTransition = 0;
          sp.state = SpringtrapState.RETREATING;
          sp.ventBlockedTimer = 0;
          sp.moveTimer = 0;
          soundEngine.playVentMove();
        }
      } else {
        sp.state = SpringtrapState.VENT_CRAWLING;
        sp.moveTimer += dt;
        if (sp.moveTimer >= Math.max(2.8, 5.4 - effectiveAI * 0.12)) {
          sp.moveTimer = 0;
          const dest = FNAF3_VENTS[ventId].destination;
          sp.prevLocation = ventId;
          sp.location = dest;
          sp.moveTransition = 0;
          if (dest === 'OFFICE_DOOR') {
            sp.state = SpringtrapState.OFFICE_ATTACK;
            sp.attackTimer = 0;
            soundEngine.playDangerSting();
          } else {
            sp.state = SpringtrapState.MOVING;
          }
          soundEngine.playVentMove();
        }
      }
    } else {
      // In camera rooms
      const viewingSpringtrap =
        snap.monitorOpen &&
        snap.mapMode === 'CAM' &&
        snap.selectedCam === sp.location &&
        snap.systems.camera === 'ONLINE';

      if (viewingSpringtrap && sp.state !== SpringtrapState.AUDIO_LURED) {
        sp.state = SpringtrapState.CAMERA_VISIBLE;
      }

      const ventSpeedBoost = snap.systems.ventilation === 'ERROR' ? 1.55 : 1.0;
      sp.moveTimer += dt * ventSpeedBoost;

      if (sp.moveTimer >= sp.moveInterval) {
        sp.moveTimer = 0;
        // High reliability move chance so Springtrap actively roams
        const moveRoll = Math.max(0.42, effectiveAI / 20);
        if (Math.random() <= moveRoll) {
          const curCam = sp.location as Fnaf3CamId;

          // Priority 1: If an active Audio Lure is pulling him, chase toward it!
          const activeLure = lureTargetBySnapshot.get(snap);
          if (activeLure && activeLure.cam !== curCam) {
            const { dist, nextStep } = getBfsDistanceAndFirstStep(curCam, activeLure.cam);
            if (dist <= 4 && nextStep !== curCam) {
              sp.prevLocation = curCam;
              sp.location = nextStep;
              sp.moveTransition = 0;
              sp.state = SpringtrapState.AUDIO_LURED;
              soundEngine.playFootstep();
              return { victory: false, jumpscareBy: null };
            }
          }

          // Priority 2: Frequently enter vents connected to the current room (~52%)
          const matchingVent = FNAF3_VENT_ORDER.find(
            (v) => FNAF3_VENTS[v].connectsFrom === curCam
          );
          if (matchingVent && snap.sealedVent !== matchingVent && Math.random() < 0.52) {
            sp.prevLocation = curCam;
            sp.location = matchingVent;
            sp.moveTransition = 0;
            sp.state = SpringtrapState.VENT_ENTERED;
            soundEngine.playVentMove();
          } else if (curCam === Fnaf3CamId.CAM_02 || curCam === Fnaf3CamId.CAM_01) {
            sp.prevLocation = curCam;
            sp.location = curCam === Fnaf3CamId.CAM_02 ? 'OFFICE_DOOR' : 'OFFICE_WINDOW';
            sp.moveTransition = 0;
            sp.state = SpringtrapState.NEAR_OFFICE;
            sp.attackTimer = 0;
            soundEngine.playDangerSting();
          } else {
            // Move steadily toward the office via camera graph
            const neighbors = [...FNAF3_CAM_NEIGHBORS[curCam]].sort(
              (a, b) => FNAF3_CAM_DISTANCE[a] - FNAF3_CAM_DISTANCE[b]
            );
            const nextCam =
              Math.random() < 0.78
                ? neighbors[0]
                : neighbors[Math.floor(Math.random() * neighbors.length)];
            sp.prevLocation = curCam;
            sp.location = nextCam;
            sp.moveTransition = 0;
            sp.state = SpringtrapState.MOVING;
            soundEngine.playFootstep();
          }
        }
      }
    }
  }

  // Warning Text
  if (
    snap.systems.audio === 'ERROR' ||
    snap.systems.camera === 'ERROR' ||
    snap.systems.ventilation === 'ERROR'
  ) {
    const errs: string[] = [];
    if (snap.systems.ventilation === 'ERROR') errs.push('VENTILATION');
    if (snap.systems.audio === 'ERROR') errs.push('AUDIO');
    if (snap.systems.camera === 'ERROR') errs.push('CAMERA');
    snap.warningText = `SYSTEM ERROR: ${errs.join(' · ')} — REBOOT LEFT PANEL [A]`;
  } else {
    snap.warningText = null;
  }

  return { victory: false, jumpscareBy: null };
}

function triggerPhantomScare(snap: Fnaf3Snapshot, id: PhantomId): void {
  snap.officePhantom = id;
  snap.officePhantomTimer = id === PhantomId.PHANTOM_PUPPET ? 3.2 : 1.4;
  snap.systems.ventilation = 'ERROR';
  snap.ventErrorTimer = 0;
  if (id === PhantomId.PHANTOM_MANGLE) {
    snap.systems.audio = 'ERROR';
  }
  soundEngine.playPhantomScare();
  soundEngine.playSystemErrorBeep();
}
