export enum GameId {
  FNAF1 = 'FNAF1',
  FNAF2 = 'FNAF2',
  FNAF3 = 'FNAF3',
}

export enum ScreenMode {
  MAIN_MENU = 'MAIN_MENU',
  NIGHT_INTRO = 'NIGHT_INTRO',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  JUMPSCARE = 'JUMPSCARE',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
}

export enum CameraId {
  CAM_01 = 'CAM_01',
  CAM_02 = 'CAM_02',
  CAM_03 = 'CAM_03',
  CAM_04 = 'CAM_04',
  CAM_05 = 'CAM_05',
  CAM_06 = 'CAM_06',
  CAM_07 = 'CAM_07',
  CAM_08 = 'CAM_08',
  CAM_09 = 'CAM_09',
  CAM_10 = 'CAM_10',
  CAM_11 = 'CAM_11',
  CAM_12 = 'CAM_12',
}

export enum AnimatronicId {
  TOY_FREDDY = 'TOY_FREDDY',
  TOY_BONNIE = 'TOY_BONNIE',
  TOY_CHICA = 'TOY_CHICA',
  MANGLE = 'MANGLE',
  BALLOON_BOY = 'BALLOON_BOY',
  WITHERED_FREDDY = 'WITHERED_FREDDY',
  WITHERED_BONNIE = 'WITHERED_BONNIE',
  WITHERED_CHICA = 'WITHERED_CHICA',
  WITHERED_FOXY = 'WITHERED_FOXY',
  PUPPET = 'PUPPET',
  GOLDEN_FREDDY = 'GOLDEN_FREDDY',
}

export enum EnemyState {
  IDLE = 'IDLE',
  STAGE = 'STAGE',
  MOVING = 'MOVING',
  CAMERA_VISIBLE = 'CAMERA_VISIBLE',
  HALLWAY = 'HALLWAY',
  VENT_APPROACH = 'VENT_APPROACH',
  VENT_OCCUPIED = 'VENT_OCCUPIED',
  OFFICE = 'OFFICE',
  ATTACK = 'ATTACK',
  RETREAT = 'RETREAT',
  DISABLED = 'DISABLED',
}

export enum RareEventType {
  NONE = 'NONE',
  GOLDEN_FREDDY_OFFICE = 'GOLDEN_FREDDY_OFFICE',
  GOLDEN_FREDDY_HALL = 'GOLDEN_FREDDY_HALL',
  SHADOW_BONNIE = 'SHADOW_BONNIE',
  SHADOW_FREDDY = 'SHADOW_FREDDY',
  RARE_ENDOSKELETON = 'RARE_ENDOSKELETON',
  HALLUCINATION_FLASH = 'HALLUCINATION_FLASH',
}

export type LocationNode =
  | CameraId
  | 'HALLWAY_FAR'
  | 'HALLWAY_NEAR'
  | 'LEFT_VENT_BLIND'
  | 'RIGHT_VENT_BLIND'
  | 'OFFICE_FLOOR'
  | 'OFFICE_CEILING'
  | 'OFFICE_BB';

export interface AnimatronicRuntime {
  id: AnimatronicId;
  name: string;
  aiLevel: number;
  state: EnemyState;
  location: LocationNode;
  prevLocation: LocationNode;
  moveTransition: number; // 0..1 smooth movement progress
  walkPhase: number;      // continuous gait/idle cycle
  routeIndex: number;
  moveTimer: number;
  moveInterval: number;
  reactionTimer: number;
  maxReactionTime: number;
  defensiveProgress: number;
  foxyFlashCount: number;
  officeStareTimer: number;
  active: boolean;
}

export interface CameraInfo {
  id: CameraId;
  code: string;
  name: string;
  shortName: string;
  description: string;
  mapX: number; // 0..100 normalized on map
  mapY: number; // 0..100 normalized on map
  mapW: number;
  mapH: number;
}

export interface AudioSettings {
  masterVolume: number; // 0..1
  musicVolume: number;  // 0..1
  sfxVolume: number;    // 0..1
  muted: boolean;
}

export interface DisplaySettings {
  brightness: number;       // 0.6..1.5
  mouseSensitivity: number; // 0..2
  reducedFlashing: boolean;
  nightDurationSec: number; // default 420 (7 mins), configurable (e.g. 240, 420)
  rareEventsEnabled: boolean;
  performanceMode: boolean; // skips per-frame film grain & extra passes for low-end devices
}

export interface ControlPreferences {
  invertPan: boolean;
  showControlHints: boolean;
}

export type CustomNightLevels = Record<AnimatronicId, number>;

export interface Fnaf1CustomLevels {
  FREDDY: number;
  BONNIE: number;
  CHICA: number;
  FOXY: number;
}

export interface Fnaf1Progress {
  unlockedNight: number;      // 1..6
  completedNights: number[];
  customNightLevels: Fnaf1CustomLevels;
}

export interface Fnaf3Progress {
  unlockedNight: number;      // 1..6
  completedNights: number[];
  extrasUnlocked: boolean;
}

export interface SaveData {
  // FNAF 2 top-level progress preserved for full backwards compatibility
  unlockedNight: number;      // 1..6
  completedNights: number[];  // e.g. [1, 2]
  customNightBeatPresets: string[];
  customNightLevels: CustomNightLevels;
  // Separate isolated progress for FNAF 1 & FNAF 3
  fnaf1: Fnaf1Progress;
  fnaf3: Fnaf3Progress;
  audio: AudioSettings;
  display: DisplaySettings;
  controls: ControlPreferences;
}

export interface OfficeThreatBlackout {
  animatronicId: AnimatronicId;
  timer: number;
  maxTime: number;
  maskRequired: boolean;
  stareComplete: boolean;
  flickerIntensity: number;
}

export interface GameSnapshot {
  nightNumber: number; // 1..6, or 7 for Custom Night
  isCustomNight: boolean;
  elapsedSec: number;
  nightDurationSec: number;
  currentHour: number; // 0 = 12 AM, 1..5 = 1..5 AM, 6 = 6 AM
  monitorOpen: boolean;
  selectedCamera: CameraId;
  disguiseOn: boolean;
  disguiseTransition: number; // 0..1
  monitorTransition: number;  // 0..1
  flashlightOn: boolean;
  flashlightBattery: number; // 0..100
  flashlightDisabledByBB: boolean;
  leftVentLightOn: boolean;
  rightVentLightOn: boolean;
  musicBoxLevel: number; // 0..100
  isWindingMusicBox: boolean;
  puppetStage: 0 | 1 | 2 | 3; // 0 = hidden, 1 = peeking, 2 = emerging, 3 = out!
  puppetAttackTimer: number;
  cameraStaticBurst: number; // 0..1
  officeBlackout: OfficeThreatBlackout | null;
  balloonBoyInOffice: boolean;
  mangleInCeiling: boolean;
  rareEvent: RareEventType;
  rareEventTimer: number;
  enemies: Record<AnimatronicId, AnimatronicRuntime>;
  jumpscareAttacker: AnimatronicId | null;
  jumpscareTimer: number;
  panOffset: number; // -1..1 camera office look pan
  fanAngle: number;
  warningText: string | null;
}
