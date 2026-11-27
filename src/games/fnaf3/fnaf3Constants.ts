import { Fnaf3CamId, Fnaf3CamInfo, Fnaf3VentId, Fnaf3VentInfo, PhantomId } from './fnaf3Types';

export const FNAF3_CAMERAS: Record<Fnaf3CamId, Fnaf3CamInfo> = {
  [Fnaf3CamId.CAM_01]: {
    id: Fnaf3CamId.CAM_01,
    code: 'CAM 01',
    name: 'East Hall End',
    shortName: 'East End',
    mapX: 52,
    mapY: 70,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_02]: {
    id: Fnaf3CamId.CAM_02,
    code: 'CAM 02',
    name: 'Outside Office Door',
    shortName: 'Hallway',
    mapX: 28,
    mapY: 72,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_03]: {
    id: Fnaf3CamId.CAM_03,
    code: 'CAM 03',
    name: 'Party Room Hallway',
    shortName: 'South Hall',
    mapX: 28,
    mapY: 50,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_04]: {
    id: Fnaf3CamId.CAM_04,
    code: 'CAM 04',
    name: 'Storage Corridor',
    shortName: 'Storage',
    mapX: 50,
    mapY: 50,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_05]: {
    id: Fnaf3CamId.CAM_05,
    code: 'CAM 05',
    name: 'Arcade Exhibit',
    shortName: 'Arcade',
    mapX: 16,
    mapY: 31,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_06]: {
    id: Fnaf3CamId.CAM_06,
    code: 'CAM 06',
    name: 'Backstage Hall',
    shortName: 'Back Hall',
    mapX: 38,
    mapY: 30,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_07]: {
    id: Fnaf3CamId.CAM_07,
    code: 'CAM 07',
    name: 'Prize & Props Corner',
    shortName: 'Props',
    mapX: 60,
    mapY: 30,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_08]: {
    id: Fnaf3CamId.CAM_08,
    code: 'CAM 08',
    name: 'Main Attraction Entry',
    shortName: 'Main Entry',
    mapX: 22,
    mapY: 11,
    mapW: 17,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_09]: {
    id: Fnaf3CamId.CAM_09,
    code: 'CAM 09',
    name: 'Classic Props Gallery',
    shortName: 'Gallery',
    mapX: 47,
    mapY: 11,
    mapW: 17,
    mapH: 13,
  },
  [Fnaf3CamId.CAM_10]: {
    id: Fnaf3CamId.CAM_10,
    code: 'CAM 10',
    name: 'Rear Service Stage',
    shortName: 'Rear Stage',
    mapX: 72,
    mapY: 11,
    mapW: 17,
    mapH: 13,
  },
};

export const FNAF3_CAMERA_ORDER: Fnaf3CamId[] = [
  Fnaf3CamId.CAM_01,
  Fnaf3CamId.CAM_02,
  Fnaf3CamId.CAM_03,
  Fnaf3CamId.CAM_04,
  Fnaf3CamId.CAM_05,
  Fnaf3CamId.CAM_06,
  Fnaf3CamId.CAM_07,
  Fnaf3CamId.CAM_08,
  Fnaf3CamId.CAM_09,
  Fnaf3CamId.CAM_10,
];

export const FNAF3_VENTS: Record<Fnaf3VentId, Fnaf3VentInfo> = {
  [Fnaf3VentId.VENT_A]: {
    id: Fnaf3VentId.VENT_A,
    code: 'CAM 11',
    name: 'West Vent Shaft (A)',
    connectsFrom: Fnaf3CamId.CAM_05,
    destination: Fnaf3CamId.CAM_02,
    mapX: 10,
    mapY: 54,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3VentId.VENT_B]: {
    id: Fnaf3VentId.VENT_B,
    code: 'CAM 12',
    name: 'Central Duct (B)',
    connectsFrom: Fnaf3CamId.CAM_06,
    destination: Fnaf3CamId.CAM_01,
    mapX: 37,
    mapY: 42,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3VentId.VENT_C]: {
    id: Fnaf3VentId.VENT_C,
    code: 'CAM 13',
    name: 'East Vent Shaft (C)',
    connectsFrom: Fnaf3CamId.CAM_07,
    destination: Fnaf3CamId.CAM_02,
    mapX: 68,
    mapY: 48,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3VentId.VENT_D]: {
    id: Fnaf3VentId.VENT_D,
    code: 'CAM 14',
    name: 'North Crawlway (D)',
    connectsFrom: Fnaf3CamId.CAM_09,
    destination: 'OFFICE_DOOR',
    mapX: 50,
    mapY: 22,
    mapW: 16,
    mapH: 13,
  },
  [Fnaf3VentId.VENT_E]: {
    id: Fnaf3VentId.VENT_E,
    code: 'CAM 15',
    name: 'Lower Office Vent (E)',
    connectsFrom: Fnaf3CamId.CAM_10,
    destination: 'OFFICE_DOOR',
    mapX: 74,
    mapY: 25,
    mapW: 16,
    mapH: 13,
  },
};

export const FNAF3_VENT_ORDER: Fnaf3VentId[] = [
  Fnaf3VentId.VENT_A,
  Fnaf3VentId.VENT_B,
  Fnaf3VentId.VENT_C,
  Fnaf3VentId.VENT_D,
  Fnaf3VentId.VENT_E,
];

// Graph connections moving toward the office or neighboring attraction rooms
export const FNAF3_CAM_NEIGHBORS: Record<Fnaf3CamId, Fnaf3CamId[]> = {
  [Fnaf3CamId.CAM_10]: [Fnaf3CamId.CAM_09, Fnaf3CamId.CAM_07],
  [Fnaf3CamId.CAM_09]: [Fnaf3CamId.CAM_08, Fnaf3CamId.CAM_06, Fnaf3CamId.CAM_10],
  [Fnaf3CamId.CAM_08]: [Fnaf3CamId.CAM_05, Fnaf3CamId.CAM_09],
  [Fnaf3CamId.CAM_07]: [Fnaf3CamId.CAM_04, Fnaf3CamId.CAM_06, Fnaf3CamId.CAM_10],
  [Fnaf3CamId.CAM_06]: [Fnaf3CamId.CAM_03, Fnaf3CamId.CAM_04, Fnaf3CamId.CAM_07, Fnaf3CamId.CAM_09],
  [Fnaf3CamId.CAM_05]: [Fnaf3CamId.CAM_03, Fnaf3CamId.CAM_06, Fnaf3CamId.CAM_08],
  [Fnaf3CamId.CAM_04]: [Fnaf3CamId.CAM_01, Fnaf3CamId.CAM_03, Fnaf3CamId.CAM_07],
  [Fnaf3CamId.CAM_03]: [Fnaf3CamId.CAM_02, Fnaf3CamId.CAM_04, Fnaf3CamId.CAM_05],
  [Fnaf3CamId.CAM_02]: [Fnaf3CamId.CAM_01, Fnaf3CamId.CAM_03],
  [Fnaf3CamId.CAM_01]: [Fnaf3CamId.CAM_02, Fnaf3CamId.CAM_04],
};

// Closer rank to office (lower = nearer to killing the player)
export const FNAF3_CAM_DISTANCE: Record<Fnaf3CamId, number> = {
  [Fnaf3CamId.CAM_02]: 1,
  [Fnaf3CamId.CAM_01]: 2,
  [Fnaf3CamId.CAM_03]: 3,
  [Fnaf3CamId.CAM_04]: 4,
  [Fnaf3CamId.CAM_05]: 5,
  [Fnaf3CamId.CAM_06]: 5,
  [Fnaf3CamId.CAM_07]: 6,
  [Fnaf3CamId.CAM_08]: 7,
  [Fnaf3CamId.CAM_09]: 7,
  [Fnaf3CamId.CAM_10]: 8,
};

export interface Fnaf3NightConfig {
  nightNumber: number;
  title: string;
  subtitle: string;
  springtrapAI: number;
  phantomActivity: number; // 0..1 multiplier
}

export const FNAF3_NIGHT_CONFIGS: Record<number, Fnaf3NightConfig> = {
  1: {
    nightNumber: 1,
    title: 'Night 1',
    subtitle: 'Springtrap prowls the attraction. Lure him away with Audio and check the Vents.',
    springtrapAI: 5,
    phantomActivity: 0.25,
  },
  2: {
    nightNumber: 2,
    title: 'Night 2',
    subtitle: 'Springtrap grows bolder in the vents while Phantoms stalk the cameras.',
    springtrapAI: 8,
    phantomActivity: 0.5,
  },
  3: {
    nightNumber: 3,
    title: 'Night 3',
    subtitle: 'Frequent system errors while Springtrap aggressively pushes toward your office.',
    springtrapAI: 11,
    phantomActivity: 0.75,
  },
  4: {
    nightNumber: 4,
    title: 'Night 4',
    subtitle: 'Rapid vent crawls and relentless attraction ambushes.',
    springtrapAI: 14,
    phantomActivity: 0.92,
  },
  5: {
    nightNumber: 5,
    title: 'Night 5',
    subtitle: 'Final shift. Every room and vent shaft must be tracked.',
    springtrapAI: 17,
    phantomActivity: 1.05,
  },
  6: {
    nightNumber: 6,
    title: 'Nightmare Mode',
    subtitle: 'Night 6 · Maximum aggression and rapid ventilation failures.',
    springtrapAI: 20,
    phantomActivity: 1.25,
  },
};

export const FNAF3_DEATH_TIPS: Record<'SPRINGTRAP' | PhantomId, string> = {
  SPRINGTRAP:
    'Play Audio on adjacent rooms to lure Springtrap away from your office, and double-click or Seal Vents on the Vent Map whenever he slips into a duct.',
  [PhantomId.PHANTOM_FREDDY]:
    'When Phantom Freddy limps past your front window, avoid staring at him directly—open the Monitor or Maintenance Panel.',
  [PhantomId.PHANTOM_FOXY]:
    'Beware looking to the left side of the office quickly when flipping down the monitor.',
  [PhantomId.PHANTOM_CHICA]:
    'Switch cameras immediately if Phantom Chica’s face appears on the CAM 05 arcade screen.',
  [PhantomId.PHANTOM_MANGLE]:
    'Close the Monitor or switch off CAM 04 immediately if you spot Phantom Mangle.',
  [PhantomId.PHANTOM_BB]:
    'Switch cameras or close the Monitor the instant Phantom Balloon Boy fills the camera view.',
  [PhantomId.PHANTOM_PUPPET]:
    'Change cameras away from CAM 08 quickly before Phantom Puppet appears in front of your face.',
};
