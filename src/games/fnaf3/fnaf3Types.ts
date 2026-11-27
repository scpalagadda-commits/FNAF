export enum Fnaf3CamId {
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
}

export enum Fnaf3VentId {
  VENT_A = 'VENT_A', // CAM 11
  VENT_B = 'VENT_B', // CAM 12
  VENT_C = 'VENT_C', // CAM 13
  VENT_D = 'VENT_D', // CAM 14
  VENT_E = 'VENT_E', // CAM 15
}

export enum SpringtrapState {
  IDLE = 'IDLE',
  MOVING = 'MOVING',
  CAMERA_VISIBLE = 'CAMERA_VISIBLE',
  AUDIO_LURED = 'AUDIO_LURED',
  VENT_ENTERED = 'VENT_ENTERED',
  VENT_CRAWLING = 'VENT_CRAWLING',
  VENT_SEALED = 'VENT_SEALED',
  NEAR_OFFICE = 'NEAR_OFFICE',
  OFFICE_ATTACK = 'OFFICE_ATTACK',
  RETREATING = 'RETREATING',
}

export enum PhantomId {
  PHANTOM_FREDDY = 'PHANTOM_FREDDY',
  PHANTOM_FOXY = 'PHANTOM_FOXY',
  PHANTOM_CHICA = 'PHANTOM_CHICA',
  PHANTOM_MANGLE = 'PHANTOM_MANGLE',
  PHANTOM_BB = 'PHANTOM_BB',
  PHANTOM_PUPPET = 'PHANTOM_PUPPET',
}

export type SystemStatus = 'ONLINE' | 'ERROR' | 'REBOOTING';
export type RebootTarget = 'audio' | 'camera' | 'ventilation' | 'all' | null;

export type Fnaf3Node = Fnaf3CamId | Fnaf3VentId | 'OFFICE_WINDOW' | 'OFFICE_DOOR';

export interface Fnaf3CamInfo {
  id: Fnaf3CamId;
  code: string;
  name: string;
  shortName: string;
  mapX: number;
  mapY: number;
  mapW: number;
  mapH: number;
}

export interface Fnaf3VentInfo {
  id: Fnaf3VentId;
  code: string;
  name: string;
  connectsFrom: Fnaf3CamId;
  destination: Fnaf3CamId | 'OFFICE_DOOR';
  mapX: number;
  mapY: number;
  mapW: number;
  mapH: number;
}

export interface SpringtrapRuntime {
  aiLevel: number;
  state: SpringtrapState;
  location: Fnaf3Node;
  prevLocation: Fnaf3Node;
  moveTransition: number;
  walkPhase: number;
  moveTimer: number;
  moveInterval: number;
  attackTimer: number;
  ventBlockedTimer: number;
  audioUsesLeft: number; // audio device degrades after multiple uses
}

export interface Fnaf3Systems {
  audio: SystemStatus;
  camera: SystemStatus;
  ventilation: SystemStatus;
}

export interface Fnaf3Snapshot {
  nightNumber: number;
  elapsedSec: number;
  nightDurationSec: number;
  currentHour: number;
  monitorOpen: boolean;
  monitorTransition: number;
  selectedCam: Fnaf3CamId;
  selectedVent: Fnaf3VentId;
  mapMode: 'CAM' | 'VENT';
  cameraStaticBurst: number;
  sealedVent: Fnaf3VentId | null;
  audioCooldown: number;
  audioPulseCam: Fnaf3CamId | null;
  audioPulseTimer: number;
  maintenanceOpen: boolean;
  maintenanceTransition: number;
  systems: Fnaf3Systems;
  rebootTarget: RebootTarget;
  rebootProgress: number; // 0..1
  cameraUsesSinceError: number;
  audioUsesSinceError: number;
  ventErrorTimer: number; // time ventilation has been in ERROR
  ventBlackout: number; // 0..1 visual dimming pulse
  springtrap: SpringtrapRuntime;
  hallwayFreddyTimer: number; // > 0 when Phantom Freddy walks past office window
  hallwayFreddyPos: number; // 0..1 walk progress left->right
  officePhantom: PhantomId | null;
  officePhantomTimer: number;
  foxyReadyInOffice: boolean; // Phantom Foxy standing left of office after camera flip
  camPhantom: { id: PhantomId; cam: Fnaf3CamId; stareTimer: number } | null;
  jumpscareAttacker: 'SPRINGTRAP' | PhantomId | null;
  jumpscareTimer: number;
  panOffset: number;
  fanAngle: number;
  warningText: string | null;
}
