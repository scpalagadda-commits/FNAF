import { soundEngine } from '../../game/audio';
import { Fnaf1CustomLevels } from '../../game/types';
import { FNAF1_ENEMY_NAMES, FNAF1_NIGHT_CONFIGS, FNAF1_ROUTES } from './fnaf1Constants';
import { Fnaf1CamId, Fnaf1EnemyId, Fnaf1EnemyRuntime, Fnaf1Snapshot } from './fnaf1Types';

export function createFnaf1Snapshot(params: {
  nightNumber: number;
  isCustomNight: boolean;
  customLevels: Fnaf1CustomLevels;
  nightDurationSec: number;
}): Fnaf1Snapshot {
  const { nightNumber, isCustomNight, customLevels, nightDurationSec } = params;
  const cfg = FNAF1_NIGHT_CONFIGS[Math.min(6, Math.max(1, nightNumber))];
  const levels = isCustomNight ? customLevels : cfg.levels;

  const makeEnemy = (
    id: Fnaf1EnemyId,
    aiLevel: number,
    startLoc: Fnaf1CamId,
    baseInterval: number
  ): Fnaf1EnemyRuntime => ({
    id,
    name: FNAF1_ENEMY_NAMES[id],
    aiLevel,
    location: startLoc,
    prevLocation: startLoc,
    moveTransition: 1,
    walkPhase: Math.random() * Math.PI * 2,
    routeIndex: 0,
    moveTimer: baseInterval * (0.65 + Math.random() * 0.5),
    moveInterval: Math.max(2.8, baseInterval - aiLevel * 0.36),
    doorWaitTimer: 0,
    active: aiLevel > 0,
  });

  return {
    nightNumber,
    isCustomNight,
    elapsedSec: 0,
    nightDurationSec,
    currentHour: 0,
    power: 100,
    usageLevel: 1,
    leftDoorClosed: false,
    rightDoorClosed: false,
    leftDoorAnim: 0,
    rightDoorAnim: 0,
    leftLightOn: false,
    rightLightOn: false,
    monitorOpen: false,
    monitorTransition: 0,
    selectedCamera: Fnaf1CamId.CAM_1A,
    cameraStaticBurst: 0,
    foxyStage: 0,
    foxyRunTimer: 0,
    foxyBangCount: 0,
    goldenFreddyActive: false,
    goldenFreddyTimer: 0,
    powerOutage: false,
    outagePhase: 'NONE',
    outageTimer: 0,
    outageNoteStep: 0,
    panOffset: 0,
    fanAngle: 0,
    enemies: {
      [Fnaf1EnemyId.FREDDY]: makeEnemy(Fnaf1EnemyId.FREDDY, levels.FREDDY, Fnaf1CamId.CAM_1A, 12.5),
      [Fnaf1EnemyId.BONNIE]: makeEnemy(Fnaf1EnemyId.BONNIE, levels.BONNIE, Fnaf1CamId.CAM_1A, 9.2),
      [Fnaf1EnemyId.CHICA]: makeEnemy(Fnaf1EnemyId.CHICA, levels.CHICA, Fnaf1CamId.CAM_1A, 10.4),
      [Fnaf1EnemyId.FOXY]: makeEnemy(Fnaf1EnemyId.FOXY, levels.FOXY, Fnaf1CamId.CAM_1C, 11.5),
      [Fnaf1EnemyId.GOLDEN_FREDDY]: {
        id: Fnaf1EnemyId.GOLDEN_FREDDY,
        name: 'Golden Freddy',
        aiLevel: 1,
        location: Fnaf1CamId.CAM_2B,
        prevLocation: Fnaf1CamId.CAM_2B,
        moveTransition: 1,
        walkPhase: 0,
        routeIndex: 0,
        moveTimer: 999,
        moveInterval: 999,
        doorWaitTimer: 0,
        active: false,
      },
    },
    jumpscareAttacker: null,
    jumpscareTimer: 0,
    kitchenNoiseTimer: 0,
  };
}

export interface Fnaf1StepResult {
  victory: boolean;
  jumpscareBy: Fnaf1EnemyId | null;
}

export function stepFnaf1Simulation(
  snap: Fnaf1Snapshot,
  input: {
    dt: number;
    targetPan: number;
    rareEventsEnabled: boolean;
  }
): Fnaf1StepResult {
  const { dt } = input;
  if (snap.jumpscareAttacker) {
    snap.jumpscareTimer += dt;
    return { victory: false, jumpscareBy: null };
  }

  // Advance clock (keeps ticking even during power outage!)
  snap.elapsedSec += dt;
  const hourFloat = (snap.elapsedSec / snap.nightDurationSec) * 6;
  snap.currentHour = Math.min(6, Math.floor(hourFloat));
  if (snap.elapsedSec >= snap.nightDurationSec) {
    snap.currentHour = 6;
    return { victory: true, jumpscareBy: null };
  }

  // Smooth pan & fan rotation
  snap.panOffset += (input.targetPan - snap.panOffset) * Math.min(1, dt * 8.5);
  if (!snap.powerOutage) {
    snap.fanAngle = (snap.fanAngle + dt * 19) % (Math.PI * 2);
  }
  snap.cameraStaticBurst = Math.max(0, snap.cameraStaticBurst - dt * 2.5);
  snap.kitchenNoiseTimer = Math.max(0, snap.kitchenNoiseTimer - dt);

  // Smooth doors & monitor transition
  const doorSpeed = dt * 11;
  snap.leftDoorAnim += ((snap.leftDoorClosed ? 1 : 0) - snap.leftDoorAnim) * Math.min(1, doorSpeed);
  snap.rightDoorAnim +=
    ((snap.rightDoorClosed ? 1 : 0) - snap.rightDoorAnim) * Math.min(1, doorSpeed);
  snap.monitorTransition +=
    ((snap.monitorOpen ? 1 : 0) - snap.monitorTransition) * Math.min(1, dt * 16);

  // Smooth animatronic walk transitions
  for (const e of Object.values(snap.enemies)) {
    if (e.moveTransition < 1) {
      e.moveTransition = Math.min(1, e.moveTransition + dt * 0.72);
      e.walkPhase += dt * 7.5;
    } else {
      e.walkPhase += dt * 1.4;
    }
  }

  // Power Outage State Machine
  if (snap.powerOutage) {
    snap.outageTimer += dt;
    if (snap.outagePhase === 'MUSIC') {
      const noteIdx = Math.floor(snap.outageTimer / 0.36);
      if (noteIdx > snap.outageNoteStep) {
        snap.outageNoteStep = noteIdx;
        soundEngine.playOutageMusicNote(noteIdx);
      }
      if (snap.outageTimer >= 6.5) {
        snap.outagePhase = 'BLACKOUT';
        snap.outageTimer = 0;
      }
    } else if (snap.outagePhase === 'BLACKOUT') {
      if (snap.outageTimer >= 2.3) {
        snap.jumpscareAttacker = Fnaf1EnemyId.FREDDY;
        snap.jumpscareTimer = 0.01;
        return { victory: false, jumpscareBy: Fnaf1EnemyId.FREDDY };
      }
    }
    return { victory: false, jumpscareBy: null };
  }

  // Power Drain calculation (Usage 1..5)
  let usage = 1;
  if (snap.leftDoorClosed) usage++;
  if (snap.rightDoorClosed) usage++;
  if (snap.leftLightOn) usage++;
  if (snap.rightLightOn) usage++;
  if (snap.monitorOpen) usage++;
  snap.usageLevel = usage;

  // Calibrated for ~420s night: usage 1 drains ~0.125%/s (~52% all night), usage 3 drains ~0.37%/s, usage 5 drains ~0.68%/s
  const drainRate = 0.08 + (usage - 1) * 0.145;
  snap.power = Math.max(0, snap.power - drainRate * dt);

  if (snap.power <= 0) {
    snap.power = 0;
    snap.powerOutage = true;
    snap.outagePhase = 'MUSIC';
    snap.outageTimer = 0;
    snap.outageNoteStep = -1;
    if (snap.leftDoorClosed) {
      snap.leftDoorClosed = false;
      soundEngine.playDoorSlam(false);
    }
    if (snap.rightDoorClosed) {
      snap.rightDoorClosed = false;
      soundEngine.playDoorSlam(false);
    }
    snap.leftLightOn = false;
    snap.rightLightOn = false;
    snap.monitorOpen = false;
    soundEngine.playDoorLightHum(false);
    soundEngine.playPowerOutage();
    return { victory: false, jumpscareBy: null };
  }

  // Golden Freddy office timer (must raise monitor to banish!)
  if (snap.goldenFreddyActive) {
    if (snap.monitorOpen) {
      snap.goldenFreddyActive = false;
      snap.goldenFreddyTimer = 0;
    } else {
      snap.goldenFreddyTimer += dt;
      if (snap.goldenFreddyTimer >= 2.2) {
        snap.jumpscareAttacker = Fnaf1EnemyId.GOLDEN_FREDDY;
        snap.jumpscareTimer = 0.01;
        return { victory: false, jumpscareBy: Fnaf1EnemyId.GOLDEN_FREDDY };
      }
    }
  } else if (
    input.rareEventsEnabled &&
    snap.monitorOpen &&
    snap.selectedCamera === Fnaf1CamId.CAM_2B &&
    Math.random() < dt * 0.08
  ) {
    snap.goldenFreddyActive = true;
    snap.goldenFreddyTimer = 0;
    soundEngine.playFreddyLaugh();
  }

  // Foxy West Hall sprint active
  const foxy = snap.enemies[Fnaf1EnemyId.FOXY];
  if (snap.foxyRunTimer > 0) {
    snap.foxyRunTimer -= dt;
    if (snap.foxyRunTimer <= 0) {
      if (snap.leftDoorClosed) {
        // Blocked! Bangs door, steals some power, resets to Pirate Cove
        const penalty = Math.min(snap.power, 1 + snap.foxyBangCount * 3);
        snap.power = Math.max(0, snap.power - penalty);
        snap.foxyBangCount++;
        snap.foxyStage = Math.random() < 0.5 ? 0 : 1;
        foxy.prevLocation = 'WEST_HALL_RUN';
        foxy.location = Fnaf1CamId.CAM_1C;
        foxy.moveTransition = 0;
        foxy.moveTimer = foxy.moveInterval * 1.4;
        soundEngine.playDoorSlam(true);
      } else {
        snap.jumpscareAttacker = Fnaf1EnemyId.FOXY;
        snap.jumpscareTimer = 0.01;
        return { victory: false, jumpscareBy: Fnaf1EnemyId.FOXY };
      }
    }
  }

  // Late-night escalation
  const hourBoost = 1 + snap.currentHour * 0.07;

  // Bonnie AI (Left route)
  const bonnie = snap.enemies[Fnaf1EnemyId.BONNIE];
  if (bonnie.active) {
    if (bonnie.location === 'LEFT_DOOR') {
      bonnie.doorWaitTimer += dt;
      if (bonnie.doorWaitTimer >= 5.2) {
        if (snap.leftDoorClosed) {
          // Retreats back to Dining Area
          bonnie.prevLocation = 'LEFT_DOOR';
          bonnie.location = Fnaf1CamId.CAM_1B;
          bonnie.routeIndex = 1;
          bonnie.moveTransition = 0;
          bonnie.doorWaitTimer = 0;
          bonnie.moveTimer = bonnie.moveInterval;
        } else {
          snap.jumpscareAttacker = Fnaf1EnemyId.BONNIE;
          snap.jumpscareTimer = 0.01;
          return { victory: false, jumpscareBy: Fnaf1EnemyId.BONNIE };
        }
      }
    } else {
      bonnie.moveTimer -= dt * hourBoost;
      if (bonnie.moveTimer <= 0) {
        bonnie.moveTimer = bonnie.moveInterval * (0.75 + Math.random() * 0.5);
        const route = FNAF1_ROUTES[Fnaf1EnemyId.BONNIE];
        const nextIdx = Math.min(route.length - 1, bonnie.routeIndex + 1);
        bonnie.prevLocation = bonnie.location;
        bonnie.routeIndex = nextIdx;
        bonnie.location = route[nextIdx];
        bonnie.moveTransition = 0;
        bonnie.doorWaitTimer = 0;
        if (snap.monitorOpen) snap.cameraStaticBurst = Math.max(snap.cameraStaticBurst, 0.45);
        if (bonnie.location === 'LEFT_DOOR') {
          soundEngine.playFootstep();
        }
      }
    }
  }

  // Chica AI (Right route)
  const chica = snap.enemies[Fnaf1EnemyId.CHICA];
  if (chica.active) {
    if (chica.location === 'RIGHT_DOOR') {
      chica.doorWaitTimer += dt;
      if (chica.doorWaitTimer >= 5.5) {
        if (snap.rightDoorClosed) {
          chica.prevLocation = 'RIGHT_DOOR';
          chica.location = Fnaf1CamId.CAM_1B;
          chica.routeIndex = 1;
          chica.moveTransition = 0;
          chica.doorWaitTimer = 0;
          chica.moveTimer = chica.moveInterval;
        } else {
          snap.jumpscareAttacker = Fnaf1EnemyId.CHICA;
          snap.jumpscareTimer = 0.01;
          return { victory: false, jumpscareBy: Fnaf1EnemyId.CHICA };
        }
      }
    } else {
      chica.moveTimer -= dt * hourBoost;
      if (chica.moveTimer <= 0) {
        chica.moveTimer = chica.moveInterval * (0.75 + Math.random() * 0.5);
        const route = FNAF1_ROUTES[Fnaf1EnemyId.CHICA];
        const nextIdx = Math.min(route.length - 1, chica.routeIndex + 1);
        chica.prevLocation = chica.location;
        chica.routeIndex = nextIdx;
        chica.location = route[nextIdx];
        chica.moveTransition = 0;
        chica.doorWaitTimer = 0;
        if (chica.location === Fnaf1CamId.CAM_6) {
          snap.kitchenNoiseTimer = 3.5;
          soundEngine.playKitchenClatter();
        }
        if (snap.monitorOpen) snap.cameraStaticBurst = Math.max(snap.cameraStaticBurst, 0.45);
      }
    }
  }

  // Freddy AI (Right route, slowed/stalled when camera is actively watching him)
  const freddy = snap.enemies[Fnaf1EnemyId.FREDDY];
  const freddyUnlocked =
    freddy.active &&
    (snap.currentHour >= 2 ||
      (bonnie.location !== Fnaf1CamId.CAM_1A && chica.location !== Fnaf1CamId.CAM_1A));
  if (freddyUnlocked) {
    const beingWatched = snap.monitorOpen && snap.selectedCamera === freddy.location;
    if (freddy.location === 'RIGHT_DOOR') {
      // Freddy waits outside right doorway; if Right Door is open when monitor goes up, he slips in!
      if (!snap.rightDoorClosed && snap.monitorOpen) {
        freddy.doorWaitTimer += dt * 1.4;
      } else {
        freddy.doorWaitTimer += dt * 0.5;
      }
      if (freddy.doorWaitTimer >= 4.2) {
        if (snap.rightDoorClosed) {
          freddy.prevLocation = 'RIGHT_DOOR';
          freddy.location = Fnaf1CamId.CAM_4A;
          freddy.routeIndex = 4;
          freddy.moveTransition = 0;
          freddy.doorWaitTimer = 0;
          freddy.moveTimer = freddy.moveInterval;
        } else {
          snap.jumpscareAttacker = Fnaf1EnemyId.FREDDY;
          snap.jumpscareTimer = 0.01;
          return { victory: false, jumpscareBy: Fnaf1EnemyId.FREDDY };
        }
      }
    } else if (!beingWatched) {
      freddy.moveTimer -= dt * hourBoost;
      if (freddy.moveTimer <= 0) {
        freddy.moveTimer = freddy.moveInterval * (0.8 + Math.random() * 0.45);
        const route = FNAF1_ROUTES[Fnaf1EnemyId.FREDDY];
        const nextIdx = Math.min(route.length - 1, freddy.routeIndex + 1);
        freddy.prevLocation = freddy.location;
        freddy.routeIndex = nextIdx;
        freddy.location = route[nextIdx];
        freddy.moveTransition = 0;
        freddy.doorWaitTimer = 0;
        soundEngine.playFreddyLaugh();
        if (freddy.location === Fnaf1CamId.CAM_6) {
          snap.kitchenNoiseTimer = 3.5;
        }
      }
    }
  }

  // Foxy AI (Camera neglect makes him advance Pirate Cove stages 0 -> 1 -> 2 -> 3 -> West Hall sprint!)
  if (foxy.active && snap.foxyRunTimer <= 0) {
    const camWatchFactor = snap.monitorOpen ? 0.25 : 1.15;
    foxy.moveTimer -= dt * camWatchFactor * hourBoost;
    if (foxy.moveTimer <= 0) {
      foxy.moveTimer = foxy.moveInterval * (0.85 + Math.random() * 0.4);
      if (snap.foxyStage < 3) {
        snap.foxyStage = (snap.foxyStage + 1) as 0 | 1 | 2 | 3;
        if (snap.foxyStage === 3) {
          // Sprints down West Hall!
          foxy.prevLocation = Fnaf1CamId.CAM_1C;
          foxy.location = 'WEST_HALL_RUN';
          foxy.moveTransition = 0;
          snap.foxyRunTimer = 4.2;
          soundEngine.playFoxyRun();
        }
      }
    }
  }

  return { victory: false, jumpscareBy: null };
}
