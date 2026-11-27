import { soundEngine } from './audio';
import {
  ANIMATRONIC_NAMES,
  ANIMATRONIC_ROUTES,
  NIGHT_CONFIGS,
} from './constants';
import {
  AnimatronicId,
  AnimatronicRuntime,
  CameraId,
  CustomNightLevels,
  EnemyState,
  GameSnapshot,
  LocationNode,
  RareEventType,
} from './types';

export interface SimulationInput {
  dt: number;
  flashlightWanted: boolean;
  leftVentWanted: boolean;
  rightVentWanted: boolean;
  windingWanted: boolean;
  targetPan: number;
  rareEventsEnabled: boolean;
}

export interface SimulationResult {
  jumpscareBy: AnimatronicId | null;
  victory: boolean;
}

export function createNightSnapshot(params: {
  nightNumber: number;
  isCustomNight: boolean;
  customLevels: CustomNightLevels;
  nightDurationSec: number;
}): GameSnapshot {
  const { nightNumber, isCustomNight, customLevels, nightDurationSec } = params;
  const cfg = NIGHT_CONFIGS[Math.min(6, Math.max(1, nightNumber))];
  const levels = isCustomNight ? customLevels : cfg.baseLevels;

  const enemies = {} as Record<AnimatronicId, AnimatronicRuntime>;

  (Object.keys(ANIMATRONIC_ROUTES) as AnimatronicId[]).forEach((id) => {
    const route = ANIMATRONIC_ROUTES[id];
    const aiLevel = levels[id] ?? 0;
    const isStageStart =
      id === AnimatronicId.TOY_FREDDY ||
      id === AnimatronicId.TOY_BONNIE ||
      id === AnimatronicId.TOY_CHICA ||
      id === AnimatronicId.MANGLE ||
      id === AnimatronicId.BALLOON_BOY;

    enemies[id] = {
      id,
      name: ANIMATRONIC_NAMES[id],
      aiLevel,
      state: aiLevel <= 0 ? EnemyState.DISABLED : isStageStart ? EnemyState.STAGE : EnemyState.IDLE,
      location: route[0],
      prevLocation: route[0],
      moveTransition: 1,
      walkPhase: Math.random() * Math.PI * 2,
      routeIndex: 0,
      moveTimer: 0,
      moveInterval: computeMoveInterval(id, aiLevel),
      reactionTimer: 0,
      maxReactionTime: getMaxReactionTime(id, nightNumber),
      defensiveProgress: 0,
      foxyFlashCount: 0,
      officeStareTimer: 0,
      active: aiLevel > 0,
    };
  });

  return {
    nightNumber,
    isCustomNight,
    elapsedSec: 0,
    nightDurationSec,
    currentHour: 0,
    monitorOpen: false,
    selectedCamera: CameraId.CAM_09,
    disguiseOn: false,
    disguiseTransition: 0,
    monitorTransition: 0,
    flashlightOn: false,
    flashlightBattery: 100,
    flashlightDisabledByBB: false,
    leftVentLightOn: false,
    rightVentLightOn: false,
    musicBoxLevel: 100,
    isWindingMusicBox: false,
    puppetStage: 0,
    puppetAttackTimer: 0,
    cameraStaticBurst: 0,
    officeBlackout: null,
    balloonBoyInOffice: false,
    mangleInCeiling: false,
    rareEvent: RareEventType.NONE,
    rareEventTimer: 0,
    enemies,
    jumpscareAttacker: null,
    jumpscareTimer: 0,
    panOffset: 0,
    fanAngle: 0,
    warningText: null,
  };
}

function computeMoveInterval(id: AnimatronicId, aiLevel: number): number {
  if (aiLevel <= 0) return 999;
  const clamped = Math.min(20, Math.max(1, aiLevel));
  // Higher AI level => shorter wait between movement opportunities
  const base = id === AnimatronicId.WITHERED_FOXY ? 4.2 : 5.2;
  return Math.max(2.1, base - clamped * 0.14 + Math.random() * 1.4);
}

function getMaxReactionTime(id: AnimatronicId, nightNumber: number): number {
  const nightScale = Math.max(0.55, 1.08 - (nightNumber - 1) * 0.09);
  if (id === AnimatronicId.WITHERED_FOXY) return 10.5 * nightScale;
  if (id === AnimatronicId.WITHERED_BONNIE || id === AnimatronicId.WITHERED_CHICA) {
    return 7.5 * nightScale;
  }
  return 9.5 * nightScale;
}

export function stepSimulation(
  snap: GameSnapshot,
  input: SimulationInput
): SimulationResult {
  const { dt } = input;
  const cfg = NIGHT_CONFIGS[Math.min(6, Math.max(1, snap.nightNumber))];

  // 1. Advance clock & fan
  snap.elapsedSec += dt;
  snap.fanAngle = (snap.fanAngle + dt * 19) % (Math.PI * 2);
  snap.panOffset += (input.targetPan - snap.panOffset) * Math.min(1, dt * 8);

  const hourFloat = (snap.elapsedSec / snap.nightDurationSec) * 6;
  snap.currentHour = Math.min(6, Math.floor(hourFloat));

  if (snap.elapsedSec >= snap.nightDurationSec) {
    return { jumpscareBy: null, victory: true };
  }

  // Smooth UI transitions
  const maskTarget = snap.disguiseOn ? 1 : 0;
  snap.disguiseTransition += (maskTarget - snap.disguiseTransition) * Math.min(1, dt * 16);
  const monTarget = snap.monitorOpen ? 1 : 0;
  snap.monitorTransition += (monTarget - snap.monitorTransition) * Math.min(1, dt * 18);
  snap.cameraStaticBurst = Math.max(0, snap.cameraStaticBurst - dt * 2.4);

  // 2. Enforce mutually exclusive hardware states
  const canUseLights = !snap.monitorOpen && !snap.disguiseOn && !snap.flashlightDisabledByBB;

  if (canUseLights && input.flashlightWanted && snap.flashlightBattery > 0) {
    if (!snap.flashlightOn) soundEngine.playFlashlightToggle(true);
    snap.flashlightOn = true;
    snap.flashlightBattery = Math.max(0, snap.flashlightBattery - dt * 4.2);
  } else {
    if (snap.flashlightOn) soundEngine.playFlashlightToggle(false);
    snap.flashlightOn = false;
  }

  if (canUseLights && input.leftVentWanted && !input.rightVentWanted) {
    snap.leftVentLightOn = true;
    snap.rightVentLightOn = false;
  } else if (canUseLights && input.rightVentWanted && !input.leftVentWanted) {
    snap.rightVentLightOn = true;
    snap.leftVentLightOn = false;
  } else {
    snap.leftVentLightOn = false;
    snap.rightVentLightOn = false;
  }

  // 3. Music Box & The Puppet (windable from the desk music box or CAM 11)
  const puppet = snap.enemies[AnimatronicId.PUPPET];
  const atDeskOrCam11 =
    !snap.monitorOpen || snap.selectedCamera === CameraId.CAM_11;
  const canWind =
    atDeskOrCam11 &&
    !snap.disguiseOn &&
    input.windingWanted;

  snap.isWindingMusicBox = canWind && snap.puppetStage < 3;

  if (snap.isWindingMusicBox) {
    snap.musicBoxLevel = Math.min(100, snap.musicBoxLevel + dt * 28);
  } else if (puppet.active && snap.puppetStage < 3) {
    const customPuppetScale = snap.isCustomNight
      ? 0.55 + (puppet.aiLevel / 20) * 1.1
      : 1.0;
    const drainRate = cfg.musicDrainPerSec * customPuppetScale;
    snap.musicBoxLevel = Math.max(0, snap.musicBoxLevel - dt * drainRate);
  }

  if (puppet.active) {
    if (snap.musicBoxLevel <= 0) {
      if (snap.puppetStage < 3) {
        snap.puppetStage = 3;
        snap.puppetAttackTimer = 0;
        puppet.state = EnemyState.ATTACK;
        soundEngine.playWarningBeep();
      }
      snap.puppetAttackTimer += dt;
      if (snap.puppetAttackTimer >= 6.0) {
        return { jumpscareBy: AnimatronicId.PUPPET, victory: false };
      }
    } else if (snap.musicBoxLevel < 18) {
      snap.puppetStage = 2;
      puppet.state = EnemyState.CAMERA_VISIBLE;
    } else if (snap.musicBoxLevel < 36) {
      snap.puppetStage = 1;
      puppet.state = EnemyState.CAMERA_VISIBLE;
    } else {
      snap.puppetStage = 0;
      puppet.state = EnemyState.IDLE;
    }
  }

  // 4. Handle active Office Blackout Threat (Toy Freddy, W. Freddy, W. Bonnie, W. Chica)
  if (snap.officeBlackout) {
    const bo = snap.officeBlackout;
    bo.timer += dt;

    if (snap.disguiseOn) {
      // Wearing disguise protects and makes the animatronic leave after ~2.0s stare
      if (bo.timer <= bo.maxTime || bo.stareComplete) {
        bo.stareComplete = true;
        if (bo.timer >= bo.maxTime + 1.85) {
          // Threat defeated -> retreat!
          const enemy = snap.enemies[bo.animatronicId];
          retreatEnemy(enemy, 1);
          snap.officeBlackout = null;
        }
      } else {
        return { jumpscareBy: bo.animatronicId, victory: false };
      }
    } else {
      // Disguise NOT worn!
      if (bo.stareComplete) {
        // Player took off mask too early!
        return { jumpscareBy: bo.animatronicId, victory: false };
      }
      if (bo.timer >= bo.maxTime) {
        return { jumpscareBy: bo.animatronicId, victory: false };
      }
    }
  }

  // 5. Handle Mangle hanging on the office ceiling
  if (snap.mangleInCeiling) {
    const mangle = snap.enemies[AnimatronicId.MANGLE];
    if (snap.disguiseOn) {
      mangle.defensiveProgress += dt;
      if (mangle.defensiveProgress >= 2.2) {
        snap.mangleInCeiling = false;
        retreatEnemy(mangle, 2);
      }
    } else if (!snap.monitorOpen) {
      mangle.reactionTimer += dt;
      if (mangle.reactionTimer >= 9.5) {
        return { jumpscareBy: AnimatronicId.MANGLE, victory: false };
      }
    }
  }

  // 6. Rare events (Golden Freddy, Shadow Bonnie, Shadow Freddy, Endoskeleton)
  if (input.rareEventsEnabled) {
    const gf = snap.enemies[AnimatronicId.GOLDEN_FREDDY];
    if (snap.rareEvent === RareEventType.GOLDEN_FREDDY_OFFICE) {
      snap.rareEventTimer += dt;
      if (snap.disguiseOn || snap.monitorOpen) {
        if (snap.rareEventTimer > 0.35) {
          snap.rareEvent = RareEventType.NONE;
          snap.rareEventTimer = 0;
        }
      } else if (snap.rareEventTimer >= 2.0) {
        return { jumpscareBy: AnimatronicId.GOLDEN_FREDDY, victory: false };
      }
    } else if (snap.rareEvent === RareEventType.GOLDEN_FREDDY_HALL) {
      if (snap.flashlightOn) {
        snap.rareEventTimer += dt;
        if (snap.rareEventTimer >= 1.55) {
          return { jumpscareBy: AnimatronicId.GOLDEN_FREDDY, victory: false };
        }
      } else {
        snap.rareEventTimer += dt * 0.5;
        if (snap.rareEventTimer >= 3.2) {
          snap.rareEvent = RareEventType.NONE;
          snap.rareEventTimer = 0;
        }
      }
    } else if (snap.rareEvent !== RareEventType.NONE) {
      snap.rareEventTimer += dt;
      if (snap.rareEventTimer >= 4.5) {
        snap.rareEvent = RareEventType.NONE;
        snap.rareEventTimer = 0;
      }
    } else if (gf.active && Math.random() < dt * (0.004 * gf.aiLevel)) {
      if (!snap.monitorOpen && !snap.officeBlackout) {
        snap.rareEvent =
          Math.random() < 0.5
            ? RareEventType.GOLDEN_FREDDY_OFFICE
            : RareEventType.GOLDEN_FREDDY_HALL;
        snap.rareEventTimer = 0;
        soundEngine.playDangerSting();
      }
    } else if (Math.random() < dt * 0.0025) {
      const roll = Math.random();
      if (roll < 0.33) snap.rareEvent = RareEventType.SHADOW_FREDDY;
      else if (roll < 0.66) snap.rareEvent = RareEventType.RARE_ENDOSKELETON;
      else if (!snap.monitorOpen) snap.rareEvent = RareEventType.SHADOW_BONNIE;
      snap.rareEventTimer = 0;
    }
  }

  // 7. Update each roaming Animatronic
  const hourBonus = Math.floor(snap.currentHour * 0.6);

  (Object.values(snap.enemies) as AnimatronicRuntime[]).forEach((enemy) => {
    if (!enemy.active) return;

    // Smoothly advance movement transition instead of teleporting
    if (enemy.moveTransition < 1) {
      const moveSpeed = enemy.id === AnimatronicId.WITHERED_FOXY ? 0.85 : 0.62;
      enemy.moveTransition = Math.min(1, enemy.moveTransition + dt * moveSpeed);
      enemy.walkPhase += dt * (enemy.id === AnimatronicId.WITHERED_FOXY ? 12.5 : 8.2);
    } else {
      // Subtle idle servo micro-breathing when stationary
      enemy.walkPhase += dt * 1.4;
    }

    if (enemy.id === AnimatronicId.PUPPET || enemy.id === AnimatronicId.GOLDEN_FREDDY) return;
    if (enemy.id === AnimatronicId.BALLOON_BOY && snap.balloonBoyInOffice) return;
    if (enemy.id === AnimatronicId.MANGLE && snap.mangleInCeiling) return;

    // Withered Foxy special hallway mechanic
    if (enemy.id === AnimatronicId.WITHERED_FOXY) {
      const inHall = enemy.location === 'HALLWAY_FAR' || enemy.location === 'HALLWAY_NEAR';
      if (inHall) {
        if (snap.flashlightOn) {
          enemy.defensiveProgress += dt;
          if (enemy.defensiveProgress >= 0.45) {
            enemy.defensiveProgress = 0;
            enemy.reactionTimer = Math.max(0, enemy.reactionTimer - 2.6);
            enemy.foxyFlashCount += 1;
            if (enemy.foxyFlashCount >= 3) {
              enemy.foxyFlashCount = 0;
              retreatEnemy(enemy, 1); // back to CAM 07
              soundEngine.playFootstep();
            }
          }
        } else {
          enemy.reactionTimer += dt;
        }
      }
    }

    // Vent Blindspot defensive & attack logic
    const inLeftVent = enemy.location === 'LEFT_VENT_BLIND';
    const inRightVent = enemy.location === 'RIGHT_VENT_BLIND';
    if (inLeftVent || inRightVent) {
      enemy.state = EnemyState.VENT_OCCUPIED;
      if (snap.disguiseOn) {
        enemy.defensiveProgress += dt;
        if (enemy.defensiveProgress >= 2.0) {
          retreatEnemy(enemy, 1);
          soundEngine.playVentMove();
        }
      } else {
        enemy.reactionTimer += dt;
      }
    }

    // Check movement timer
    enemy.moveTimer += dt;
    if (enemy.moveTimer >= enemy.moveInterval) {
      enemy.moveTimer = 0;
      enemy.moveInterval = computeMoveInterval(enemy.id, enemy.aiLevel + hourBonus);

      // Movement opportunity roll (1..20)
      const effectiveAi = Math.min(20, enemy.aiLevel + hourBonus);
      const roll = Math.floor(Math.random() * 20) + 1;
      if (roll <= effectiveAi) {
        advanceEnemy(snap, enemy, cfg.reactionWindowSec);
      }
    }
  });

  // Check lethal timeouts after loop
  for (const enemy of Object.values(snap.enemies)) {
    if (!enemy.active) continue;

    if (enemy.id === AnimatronicId.WITHERED_FOXY) {
      if (
        (enemy.location === 'HALLWAY_FAR' || enemy.location === 'HALLWAY_NEAR') &&
        enemy.reactionTimer >= enemy.maxReactionTime
      ) {
        return { jumpscareBy: AnimatronicId.WITHERED_FOXY, victory: false };
      }
    }

    if (enemy.location === 'LEFT_VENT_BLIND' || enemy.location === 'RIGHT_VENT_BLIND') {
      if (enemy.reactionTimer >= enemy.maxReactionTime) {
        if (enemy.id === AnimatronicId.BALLOON_BOY) {
          if (!snap.balloonBoyInOffice) {
            snap.balloonBoyInOffice = true;
            snap.flashlightDisabledByBB = true;
            snap.flashlightOn = false;
            enemy.location = 'OFFICE_BB';
            enemy.state = EnemyState.OFFICE;
            soundEngine.playBalloonBoyLaugh();
          }
        } else if (enemy.id === AnimatronicId.MANGLE) {
          if (!snap.mangleInCeiling) {
            snap.mangleInCeiling = true;
            enemy.location = 'OFFICE_CEILING';
            enemy.state = EnemyState.OFFICE;
            enemy.reactionTimer = 0;
            enemy.defensiveProgress = 0;
            soundEngine.playVentMove();
          }
        } else if (
          enemy.id === AnimatronicId.TOY_BONNIE ||
          enemy.id === AnimatronicId.TOY_CHICA ||
          enemy.id === AnimatronicId.WITHERED_BONNIE ||
          enemy.id === AnimatronicId.WITHERED_CHICA
        ) {
          if (!snap.officeBlackout) {
            triggerOfficeBlackout(snap, enemy, cfg.reactionWindowSec);
          } else {
            return { jumpscareBy: enemy.id, victory: false };
          }
        }
      }
    }
  }

  // Update contextual Warning Text (never color-only signaling)
  if (snap.puppetStage === 3) {
    snap.warningText = 'CRITICAL: MUSIC BOX DEPLETED — PUPPET APPROACHING';
  } else if (snap.musicBoxLevel < 25) {
    snap.warningText = 'WARNING: WIND MUSIC BOX ON CAM 11';
  } else if (snap.officeBlackout) {
    snap.warningText = 'ALERT: PUT ON FREDDY DISGUISE [Q]';
  } else if (snap.balloonBoyInOffice) {
    snap.warningText = 'LIGHTS DISABLED BY BALLOON BOY';
  } else if (snap.flashlightBattery <= 15 && !snap.flashlightDisabledByBB) {
    snap.warningText = 'LOW FLASHLIGHT BATTERY';
  } else {
    snap.warningText = null;
  }

  return { jumpscareBy: null, victory: false };
}

function advanceEnemy(
  snap: GameSnapshot,
  enemy: AnimatronicRuntime,
  reactionWindowSec: number
): void {
  const route = ANIMATRONIC_ROUTES[enemy.id];
  if (enemy.routeIndex >= route.length - 1) {
    // At end of route: hallway/vent -> attempt entry
    const curLoc = enemy.location;
    if (curLoc === 'HALLWAY_NEAR' && enemy.id !== AnimatronicId.WITHERED_FOXY) {
      if (!snap.officeBlackout) {
        triggerOfficeBlackout(snap, enemy, reactionWindowSec);
      }
    }
    return;
  }

  const prevLoc = enemy.location;
  enemy.routeIndex += 1;
  const nextLoc: LocationNode = route[enemy.routeIndex];
  enemy.prevLocation = prevLoc;
  enemy.location = nextLoc;
  enemy.moveTransition = 0;
  enemy.reactionTimer = 0;
  enemy.defensiveProgress = 0;

  // Update state based on location
  if (nextLoc === 'HALLWAY_FAR' || nextLoc === 'HALLWAY_NEAR') {
    enemy.state = EnemyState.HALLWAY;
    soundEngine.playFootstep();
    if (nextLoc === 'HALLWAY_NEAR' && enemy.id === AnimatronicId.WITHERED_FOXY) {
      soundEngine.playDangerSting();
    }
  } else if (nextLoc === CameraId.CAM_05 || nextLoc === CameraId.CAM_06) {
    enemy.state = EnemyState.VENT_APPROACH;
    soundEngine.playVentMove();
  } else if (nextLoc === 'LEFT_VENT_BLIND' || nextLoc === 'RIGHT_VENT_BLIND') {
    enemy.state = EnemyState.VENT_OCCUPIED;
    soundEngine.playVentMove();
  } else if (nextLoc === 'OFFICE_FLOOR') {
    if (!snap.officeBlackout) {
      triggerOfficeBlackout(snap, enemy, reactionWindowSec);
    } else {
      enemy.routeIndex -= 1;
      enemy.location = prevLoc;
    }
  } else {
    enemy.state = EnemyState.MOVING;
    if (enemy.id === AnimatronicId.BALLOON_BOY && Math.random() < 0.65) {
      soundEngine.playBalloonBoyLaugh();
    } else if (snap.monitorOpen && snap.selectedCamera === nextLoc) {
      snap.cameraStaticBurst = 0.85;
      soundEngine.playCameraStaticBurst();
    }
  }
}

function triggerOfficeBlackout(
  snap: GameSnapshot,
  enemy: AnimatronicRuntime,
  reactionWindowSec: number
): void {
  // Force monitor down when office threat lunges in
  if (snap.monitorOpen) {
    snap.monitorOpen = false;
    soundEngine.playMonitorToggle(false);
  }
  enemy.prevLocation = enemy.location;
  enemy.state = EnemyState.OFFICE;
  enemy.location = 'OFFICE_FLOOR';
  enemy.moveTransition = 0;
  snap.officeBlackout = {
    animatronicId: enemy.id,
    timer: 0,
    maxTime: reactionWindowSec,
    maskRequired: true,
    stareComplete: false,
    flickerIntensity: 1,
  };
  soundEngine.playDangerSting();
}

function retreatEnemy(enemy: AnimatronicRuntime, targetRouteIdx: number): void {
  const route = ANIMATRONIC_ROUTES[enemy.id];
  const idx = Math.min(route.length - 1, Math.max(0, targetRouteIdx));
  enemy.prevLocation = enemy.location;
  enemy.routeIndex = idx;
  enemy.location = route[idx];
  enemy.moveTransition = 0;
  enemy.state = EnemyState.RETREAT;
  enemy.reactionTimer = 0;
  enemy.defensiveProgress = 0;
  enemy.moveTimer = 0;
}
