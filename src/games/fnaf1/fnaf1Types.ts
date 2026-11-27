export enum Fnaf1CamId {
  CAM_1A = 'CAM_1A',
  CAM_1B = 'CAM_1B',
  CAM_1C = 'CAM_1C',
  CAM_2A = 'CAM_2A',
  CAM_2B = 'CAM_2B',
  CAM_3 = 'CAM_3',
  CAM_4A = 'CAM_4A',
  CAM_4B = 'CAM_4B',
  CAM_5 = 'CAM_5',
  CAM_6 = 'CAM_6',
  CAM_7 = 'CAM_7',
}

export enum Fnaf1EnemyId {
  FREDDY = 'FREDDY',
  BONNIE = 'BONNIE',
  CHICA = 'CHICA',
  FOXY = 'FOXY',
  GOLDEN_FREDDY = 'GOLDEN_FREDDY',
}

export type Fnaf1Location =
  | Fnaf1CamId
  | 'LEFT_DOOR'
  | 'RIGHT_DOOR'
  | 'WEST_HALL_RUN'
  | 'OFFICE';

export interface Fnaf1CamInfo {
  id: Fnaf1CamId;
  code: string;
  name: string;
  shortName: string;
  mapX: number;
  mapY: number;
  mapW: number;
  mapH: number;
}

export interface Fnaf1EnemyRuntime {
  id: Fnaf1EnemyId;
  name: string;
  aiLevel: number;
  location: Fnaf1Location;
  prevLocation: Fnaf1Location;
  moveTransition: number;
  walkPhase: number;
  routeIndex: number;
  moveTimer: number;
  moveInterval: number;
  doorWaitTimer: number;
  active: boolean;
}

export interface Fnaf1Snapshot {
  nightNumber: number;
  isCustomNight: boolean;
  elapsedSec: number;
  nightDurationSec: number;
  currentHour: number;
  power: number; // 0..100
  usageLevel: number; // 1..5
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  leftDoorAnim: number; // 0 = open, 1 = closed
  rightDoorAnim: number;
  leftLightOn: boolean;
  rightLightOn: boolean;
  monitorOpen: boolean;
  monitorTransition: number;
  selectedCamera: Fnaf1CamId;
  cameraStaticBurst: number;
  foxyStage: 0 | 1 | 2 | 3; // 0 closed, 1 peek, 2 mostly open, 3 gone/running
  foxyRunTimer: number; // > 0 when running down West Hall
  foxyBangCount: number;
  goldenFreddyActive: boolean;
  goldenFreddyTimer: number;
  powerOutage: boolean;
  outagePhase: 'NONE' | 'MUSIC' | 'BLACKOUT';
  outageTimer: number;
  outageNoteStep: number;
  panOffset: number; // -1..1
  fanAngle: number;
  enemies: Record<Fnaf1EnemyId, Fnaf1EnemyRuntime>;
  jumpscareAttacker: Fnaf1EnemyId | null;
  jumpscareTimer: number;
  kitchenNoiseTimer: number;
}
