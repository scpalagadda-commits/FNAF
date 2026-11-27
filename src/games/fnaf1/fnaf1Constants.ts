import { Fnaf1CustomLevels } from '../../game/types';
import { Fnaf1CamId, Fnaf1CamInfo, Fnaf1EnemyId, Fnaf1Location } from './fnaf1Types';

export const FNAF1_CAMERAS: Record<Fnaf1CamId, Fnaf1CamInfo> = {
  [Fnaf1CamId.CAM_1A]: {
    id: Fnaf1CamId.CAM_1A,
    code: 'CAM 1A',
    name: 'SHOW STAGE',
    shortName: 'Stage',
    mapX: 33,
    mapY: 7,
    mapW: 20,
    mapH: 13,
  },
  [Fnaf1CamId.CAM_1B]: {
    id: Fnaf1CamId.CAM_1B,
    code: 'CAM 1B',
    name: 'DINING AREA',
    shortName: 'Dining',
    mapX: 28,
    mapY: 23,
    mapW: 28,
    mapH: 16,
  },
  [Fnaf1CamId.CAM_1C]: {
    id: Fnaf1CamId.CAM_1C,
    code: 'CAM 1C',
    name: 'PIRATE COVE',
    shortName: 'Pirate Cove',
    mapX: 16,
    mapY: 42,
    mapW: 19,
    mapH: 13,
  },
  [Fnaf1CamId.CAM_5]: {
    id: Fnaf1CamId.CAM_5,
    code: 'CAM 5',
    name: 'BACKSTAGE',
    shortName: 'Backstage',
    mapX: 6,
    mapY: 25,
    mapW: 18,
    mapH: 13,
  },
  [Fnaf1CamId.CAM_7]: {
    id: Fnaf1CamId.CAM_7,
    code: 'CAM 7',
    name: 'RESTROOMS',
    shortName: 'Restrooms',
    mapX: 68,
    mapY: 26,
    mapW: 22,
    mapH: 15,
  },
  [Fnaf1CamId.CAM_3]: {
    id: Fnaf1CamId.CAM_3,
    code: 'CAM 3',
    name: 'SUPPLY CLOSET',
    shortName: 'Closet',
    mapX: 14,
    mapY: 62,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf1CamId.CAM_2A]: {
    id: Fnaf1CamId.CAM_2A,
    code: 'CAM 2A',
    name: 'WEST HALL',
    shortName: 'W. Hall',
    mapX: 33,
    mapY: 59,
    mapW: 12,
    mapH: 14,
  },
  [Fnaf1CamId.CAM_2B]: {
    id: Fnaf1CamId.CAM_2B,
    code: 'CAM 2B',
    name: 'WEST HALL CORNER',
    shortName: 'W. Corner',
    mapX: 33,
    mapY: 76,
    mapW: 12,
    mapH: 14,
  },
  [Fnaf1CamId.CAM_4A]: {
    id: Fnaf1CamId.CAM_4A,
    code: 'CAM 4A',
    name: 'EAST HALL',
    shortName: 'E. Hall',
    mapX: 55,
    mapY: 59,
    mapW: 12,
    mapH: 14,
  },
  [Fnaf1CamId.CAM_4B]: {
    id: Fnaf1CamId.CAM_4B,
    code: 'CAM 4B',
    name: 'EAST HALL CORNER',
    shortName: 'E. Corner',
    mapX: 55,
    mapY: 76,
    mapW: 12,
    mapH: 14,
  },
  [Fnaf1CamId.CAM_6]: {
    id: Fnaf1CamId.CAM_6,
    code: 'CAM 6',
    name: 'KITCHEN (AUDIO ONLY)',
    shortName: 'Kitchen',
    mapX: 70,
    mapY: 54,
    mapW: 22,
    mapH: 17,
  },
};

export const FNAF1_CAMERA_ORDER: Fnaf1CamId[] = [
  Fnaf1CamId.CAM_1A,
  Fnaf1CamId.CAM_1B,
  Fnaf1CamId.CAM_1C,
  Fnaf1CamId.CAM_2A,
  Fnaf1CamId.CAM_2B,
  Fnaf1CamId.CAM_3,
  Fnaf1CamId.CAM_4A,
  Fnaf1CamId.CAM_4B,
  Fnaf1CamId.CAM_5,
  Fnaf1CamId.CAM_6,
  Fnaf1CamId.CAM_7,
];

export const FNAF1_ENEMY_NAMES: Record<Fnaf1EnemyId, string> = {
  [Fnaf1EnemyId.FREDDY]: 'Freddy Fazbear',
  [Fnaf1EnemyId.BONNIE]: 'Bonnie',
  [Fnaf1EnemyId.CHICA]: 'Chica',
  [Fnaf1EnemyId.FOXY]: 'Foxy',
  [Fnaf1EnemyId.GOLDEN_FREDDY]: 'Golden Freddy',
};

export const FNAF1_ROUTES: Record<Fnaf1EnemyId, Fnaf1Location[]> = {
  [Fnaf1EnemyId.BONNIE]: [
    Fnaf1CamId.CAM_1A,
    Fnaf1CamId.CAM_1B,
    Fnaf1CamId.CAM_5,
    Fnaf1CamId.CAM_2A,
    Fnaf1CamId.CAM_3,
    Fnaf1CamId.CAM_2B,
    'LEFT_DOOR',
  ],
  [Fnaf1EnemyId.CHICA]: [
    Fnaf1CamId.CAM_1A,
    Fnaf1CamId.CAM_1B,
    Fnaf1CamId.CAM_7,
    Fnaf1CamId.CAM_6,
    Fnaf1CamId.CAM_4A,
    Fnaf1CamId.CAM_4B,
    'RIGHT_DOOR',
  ],
  [Fnaf1EnemyId.FREDDY]: [
    Fnaf1CamId.CAM_1A,
    Fnaf1CamId.CAM_1B,
    Fnaf1CamId.CAM_7,
    Fnaf1CamId.CAM_6,
    Fnaf1CamId.CAM_4A,
    Fnaf1CamId.CAM_4B,
    'RIGHT_DOOR',
  ],
  [Fnaf1EnemyId.FOXY]: [Fnaf1CamId.CAM_1C, 'WEST_HALL_RUN', 'LEFT_DOOR'],
  [Fnaf1EnemyId.GOLDEN_FREDDY]: [Fnaf1CamId.CAM_2B, 'OFFICE'],
};

export interface Fnaf1NightConfig {
  night: number;
  title: string;
  subtitle: string;
  levels: Fnaf1CustomLevels;
}

export const FNAF1_NIGHT_CONFIGS: Record<number, Fnaf1NightConfig> = {
  1: {
    night: 1,
    title: 'Night 1',
    subtitle: 'Manage electrical power and inspect hallway lights.',
    levels: { FREDDY: 0, BONNIE: 2, CHICA: 2, FOXY: 0 },
  },
  2: {
    night: 2,
    title: 'Night 2',
    subtitle: 'Pirate Cove awakens — check CAM 1C periodically.',
    levels: { FREDDY: 0, BONNIE: 4, CHICA: 3, FOXY: 3 },
  },
  3: {
    night: 3,
    title: 'Night 3',
    subtitle: 'Freddy joins from the stage. Watch CAM 4B.',
    levels: { FREDDY: 3, BONNIE: 5, CHICA: 6, FOXY: 4 },
  },
  4: {
    night: 4,
    title: 'Night 4',
    subtitle: 'High Foxy speed and relentless hallway pressure.',
    levels: { FREDDY: 6, BONNIE: 7, CHICA: 8, FOXY: 8 },
  },
  5: {
    night: 5,
    title: 'Night 5',
    subtitle: 'Final shift — conserve power carefully until 6 AM.',
    levels: { FREDDY: 9, BONNIE: 10, CHICA: 10, FOXY: 11 },
  },
  6: {
    night: 6,
    title: 'Night 6',
    subtitle: 'Overtime — maximum animatronic pressure.',
    levels: { FREDDY: 13, BONNIE: 14, CHICA: 14, FOXY: 15 },
  },
};

export const FNAF1_DEATH_TIPS: Record<Fnaf1EnemyId, string> = {
  [Fnaf1EnemyId.FREDDY]:
    'Freddy approaches from the East Hall (CAM 4A -> 4B). Checking him on CAM 4B or closing the Right Door before raising your monitor stalls his advance.',
  [Fnaf1EnemyId.BONNIE]:
    'Check the Left Hallway Light [A] regularly. If Bonnie appears outside the left window, shut the Left Door [Q] until he leaves.',
  [Fnaf1EnemyId.CHICA]:
    'Listen for pot clatter in CAM 6 Kitchen and inspect the Right Hallway Light [D]. Shut the Right Door [E] whenever Chica is in the doorway.',
  [Fnaf1EnemyId.FOXY]:
    'Check cameras regularly so Foxy does not slip out of Pirate Cove (CAM 1C). If he sprints down CAM 2A, slam the Left Door [Q] immediately.',
  [Fnaf1EnemyId.GOLDEN_FREDDY]:
    'When Golden Freddy slumps inside your office, raise your Camera Monitor immediately to banish him.',
};
