import {
  AnimatronicId,
  CustomNightLevels,
  Fnaf1CustomLevels,
  GameId,
  SaveData,
} from './types';

const STORAGE_KEY = 'fnaf_collection_save_v1';
const LEGACY_FNAF2_KEY = 'fnaf2_browser_save_v1';

export const DEFAULT_CUSTOM_LEVELS: CustomNightLevels = {
  [AnimatronicId.TOY_FREDDY]: 5,
  [AnimatronicId.TOY_BONNIE]: 5,
  [AnimatronicId.TOY_CHICA]: 5,
  [AnimatronicId.MANGLE]: 5,
  [AnimatronicId.BALLOON_BOY]: 5,
  [AnimatronicId.WITHERED_FREDDY]: 5,
  [AnimatronicId.WITHERED_BONNIE]: 5,
  [AnimatronicId.WITHERED_CHICA]: 5,
  [AnimatronicId.WITHERED_FOXY]: 5,
  [AnimatronicId.PUPPET]: 10,
  [AnimatronicId.GOLDEN_FREDDY]: 2,
};

export const DEFAULT_FNAF1_CUSTOM_LEVELS: Fnaf1CustomLevels = {
  FREDDY: 5,
  BONNIE: 5,
  CHICA: 5,
  FOXY: 5,
};

export const DEFAULT_SAVE_DATA: SaveData = {
  unlockedNight: 1,
  completedNights: [],
  customNightBeatPresets: [],
  customNightLevels: { ...DEFAULT_CUSTOM_LEVELS },
  fnaf1: {
    unlockedNight: 1,
    completedNights: [],
    customNightLevels: { ...DEFAULT_FNAF1_CUSTOM_LEVELS },
  },
  fnaf3: {
    unlockedNight: 1,
    completedNights: [],
    extrasUnlocked: false,
  },
  audio: {
    masterVolume: 0.8,
    musicVolume: 0.75,
    sfxVolume: 0.85,
    muted: false,
  },
  display: {
    brightness: 1.0,
    mouseSensitivity: 1.0,
    reducedFlashing: false,
    nightDurationSec: 420,
    rareEventsEnabled: true,
    performanceMode: false,
  },
  controls: {
    invertPan: false,
    showControlHints: true,
  },
};

export function loadSaveData(): SaveData {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_FNAF2_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE_DATA);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedNight: Math.min(6, Math.max(1, parsed.unlockedNight ?? 1)),
      completedNights: Array.isArray(parsed.completedNights) ? parsed.completedNights : [],
      customNightBeatPresets: Array.isArray(parsed.customNightBeatPresets)
        ? parsed.customNightBeatPresets
        : [],
      customNightLevels: {
        ...DEFAULT_CUSTOM_LEVELS,
        ...(parsed.customNightLevels ?? {}),
      },
      fnaf1: {
        unlockedNight: Math.min(6, Math.max(1, parsed.fnaf1?.unlockedNight ?? 1)),
        completedNights: Array.isArray(parsed.fnaf1?.completedNights)
          ? parsed.fnaf1!.completedNights
          : [],
        customNightLevels: {
          ...DEFAULT_FNAF1_CUSTOM_LEVELS,
          ...(parsed.fnaf1?.customNightLevels ?? {}),
        },
      },
      fnaf3: {
        unlockedNight: Math.min(6, Math.max(1, parsed.fnaf3?.unlockedNight ?? 1)),
        completedNights: Array.isArray(parsed.fnaf3?.completedNights)
          ? parsed.fnaf3!.completedNights
          : [],
        extrasUnlocked: Boolean(parsed.fnaf3?.extrasUnlocked),
      },
      audio: {
        ...DEFAULT_SAVE_DATA.audio,
        ...(parsed.audio ?? {}),
      },
      display: {
        ...DEFAULT_SAVE_DATA.display,
        ...(parsed.display ?? {}),
      },
      controls: {
        ...DEFAULT_SAVE_DATA.controls,
        ...(parsed.controls ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function resetProgressData(keepSettings: SaveData, gameId?: GameId): SaveData {
  const next: SaveData = structuredClone(keepSettings);
  if (!gameId || gameId === GameId.FNAF1) {
    next.fnaf1 = structuredClone(DEFAULT_SAVE_DATA.fnaf1);
  }
  if (!gameId || gameId === GameId.FNAF2) {
    next.unlockedNight = 1;
    next.completedNights = [];
    next.customNightBeatPresets = [];
    next.customNightLevels = { ...DEFAULT_CUSTOM_LEVELS };
  }
  if (!gameId || gameId === GameId.FNAF3) {
    next.fnaf3 = structuredClone(DEFAULT_SAVE_DATA.fnaf3);
  }
  persistSaveData(next);
  return next;
}
