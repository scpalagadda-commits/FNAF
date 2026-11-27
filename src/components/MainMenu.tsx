import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Star,
  X,
  Sliders,
  Info,
  Play,
  Calendar,
  Cpu,
} from 'lucide-react';
import { createNightSnapshot } from '../game/aiEngine';
import {
  ANIMATRONIC_NAMES,
  CUSTOM_NIGHT_PRESETS,
  NIGHT_CONFIGS,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from '../game/constants';
import { renderOffice } from '../game/officeRenderer';
import { AnimatronicId, CustomNightLevels, SaveData } from '../game/types';
import { SettingsPanel } from './SettingsPanel';

interface MainMenuProps {
  saveData: SaveData;
  onStartNight: (nightNumber: number, isCustom: boolean) => void;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onResetProgress: () => void;
}

type MenuModal = 'none' | 'night_select' | 'custom_night' | 'settings' | 'credits';

const CUSTOM_ENEMY_ORDER: AnimatronicId[] = [
  AnimatronicId.TOY_FREDDY,
  AnimatronicId.TOY_BONNIE,
  AnimatronicId.TOY_CHICA,
  AnimatronicId.MANGLE,
  AnimatronicId.BALLOON_BOY,
  AnimatronicId.WITHERED_FREDDY,
  AnimatronicId.WITHERED_BONNIE,
  AnimatronicId.WITHERED_CHICA,
  AnimatronicId.WITHERED_FOXY,
  AnimatronicId.PUPPET,
  AnimatronicId.GOLDEN_FREDDY,
];

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  onStartNight,
  onUpdateSave,
  onResetProgress,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [modal, setModal] = useState<MenuModal>('none');

  // Animated darkened restaurant background with distant animatronic silhouette & flickering light
  useEffect(() => {
    let raf = 0;
    const dummySnap = createNightSnapshot({
      nightNumber: 1,
      isCustomNight: false,
      customLevels: saveData.customNightLevels,
      nightDurationSec: saveData.display.nightDurationSec,
    });

    const start = performance.now();
    let cachedCtx: CanvasRenderingContext2D | null = null;
    const render = (now: number) => {
      const t = (now - start) / 1000;
      const canvas = canvasRef.current;
      if (canvas) {
        if (!cachedCtx) {
          cachedCtx = canvas.getContext('2d', { alpha: false });
        }
        if (cachedCtx) {
          renderOffice(cachedCtx, dummySnap, saveData.display, t, true);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [saveData.display, saveData.customNightLevels]);

  const setCustomLevel = (id: AnimatronicId, val: number) => {
    const clamped = Math.max(0, Math.min(20, val));
    onUpdateSave((prev) => ({
      ...prev,
      customNightLevels: {
        ...prev.customNightLevels,
        [id]: clamped,
      },
    }));
  };

  const applyPreset = (levels: CustomNightLevels) => {
    onUpdateSave((prev) => ({
      ...prev,
      customNightLevels: { ...levels },
    }));
  };

  return (
    <div className="relative w-screen h-screen bg-[#03050a] overflow-hidden flex items-center">
      {/* Live atmospheric background canvas */}
      <canvas
        ref={canvasRef}
        width={VIRTUAL_WIDTH}
        height={VIRTUAL_HEIGHT}
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="crt-scanlines absolute inset-0 opacity-45" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#03050a]/95 via-[#03050a]/75 to-transparent" />

      {/* Main Menu Foreground */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-8 sm:px-14 py-10 flex flex-col justify-between min-h-[85vh]">
        {/* Distressed Game Title */}
        <div>
          <p className="font-mono-tabular text-xs tracking-[0.28em] text-zinc-400 mb-3">
            GRAND REOPENING · NIGHT SECURITY TERMINAL
          </p>
          <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl font-extrabold tracking-wide text-zinc-100 leading-[0.95] drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
            FIVE NIGHTS
            <br />
            AT FREDDY&apos;S 2
          </h1>
          {saveData.completedNights.length > 0 && (
            <div className="mt-4 flex items-center gap-2 text-amber-400">
              {saveData.completedNights.map((n) => (
                <Star key={n} className="w-5 h-5 fill-amber-400" />
              ))}
              <span className="font-mono-tabular text-xs text-zinc-400 ml-1">
                {saveData.completedNights.length} SHIFT
                {saveData.completedNights.length > 1 ? 'S' : ''} COMPLETED
              </span>
            </div>
          )}
        </div>

        {/* Arcade / Security Equipment Menu Controls */}
        <nav className="flex flex-col items-start gap-2.5 my-8 max-w-sm">
          <MenuButton
            icon={<Play className="w-4 h-4" />}
            label="NEW GAME"
            sublabel="Start Night 1"
            onClick={() => onStartNight(1, false)}
          />
          <MenuButton
            icon={<ChevronRight className="w-4 h-4" />}
            label="CONTINUE"
            sublabel={`Night ${saveData.unlockedNight}`}
            onClick={() => onStartNight(saveData.unlockedNight, false)}
          />
          <MenuButton
            icon={<Calendar className="w-4 h-4" />}
            label="NIGHT SELECT"
            sublabel={`${saveData.unlockedNight} / 6 Unlocked`}
            onClick={() => setModal('night_select')}
          />
          <MenuButton
            icon={<Cpu className="w-4 h-4" />}
            label="CUSTOM NIGHT"
            sublabel="Configure 0–20 AI"
            onClick={() => setModal('custom_night')}
          />
          <MenuButton
            icon={<Sliders className="w-4 h-4" />}
            label="SETTINGS"
            sublabel="Audio, Display & Controls"
            onClick={() => setModal('settings')}
          />
          <MenuButton
            icon={<Info className="w-4 h-4" />}
            label="CREDITS"
            sublabel="About this Recreation"
            onClick={() => setModal('credits')}
          />
        </nav>

        <div className="font-mono-tabular text-xs text-zinc-500">
          KEYBOARD & MOUSE SUPPORTED · SURVIVE 12:00 AM TO 6:00 AM
        </div>
      </div>

      {/* Modals */}
      {modal !== 'none' && (
        <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-zinc-700 p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
              <h2 className="font-display text-3xl font-bold tracking-wider text-zinc-100">
                {modal === 'night_select' && 'NIGHT SELECT'}
                {modal === 'custom_night' && 'CUSTOM NIGHT CONFIGURATION'}
                {modal === 'settings' && 'SETTINGS & CONTROLS'}
                {modal === 'credits' && 'CREDITS'}
              </h2>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal === 'night_select' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => {
                  const unlocked = n <= saveData.unlockedNight;
                  const completed = saveData.completedNights.includes(n);
                  const cfg = NIGHT_CONFIGS[n];

                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        setModal('none');
                        onStartNight(n, false);
                      }}
                      className={`text-left p-4 border transition-colors ${
                        unlocked
                          ? 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-600 cursor-pointer'
                          : 'bg-zinc-950 border-zinc-900 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-display text-2xl font-bold text-white">
                          {cfg.title.toUpperCase()}
                        </span>
                        {completed && (
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {unlocked ? cfg.subtitle : 'Complete previous night to unlock.'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {modal === 'custom_night' && (
              <div className="space-y-6">
                {/* Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-xs text-zinc-400 mr-2">
                    PRESETS:
                  </span>
                  {CUSTOM_NIGHT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.levels)}
                      className="px-3 py-1.5 text-xs font-mono-tabular bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer transition-colors"
                      title={p.description}
                    >
                      {p.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      applyPreset({
                        [AnimatronicId.TOY_FREDDY]: 0,
                        [AnimatronicId.TOY_BONNIE]: 0,
                        [AnimatronicId.TOY_CHICA]: 0,
                        [AnimatronicId.MANGLE]: 0,
                        [AnimatronicId.BALLOON_BOY]: 0,
                        [AnimatronicId.WITHERED_FREDDY]: 0,
                        [AnimatronicId.WITHERED_BONNIE]: 0,
                        [AnimatronicId.WITHERED_CHICA]: 0,
                        [AnimatronicId.WITHERED_FOXY]: 0,
                        [AnimatronicId.PUPPET]: 0,
                        [AnimatronicId.GOLDEN_FREDDY]: 0,
                      })
                    }
                    className="px-3 py-1.5 text-xs font-mono-tabular bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 cursor-pointer"
                  >
                    SET ALL 0
                  </button>
                </div>

                {/* Individual Enemy AI 0-20 Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {CUSTOM_ENEMY_ORDER.map((id) => {
                    const lvl = saveData.customNightLevels[id] ?? 0;
                    return (
                      <div
                        key={id}
                        className="bg-zinc-900/75 border border-zinc-800 p-3 flex items-center justify-between gap-2"
                      >
                        <span className="text-sm font-medium text-zinc-200 truncate">
                          {ANIMATRONIC_NAMES[id]}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setCustomLevel(id, lvl - 1)}
                            className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 font-mono-tabular text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-mono-tabular text-sm font-bold text-white">
                            {lvl}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCustomLevel(id, lvl + 1)}
                            className="w-7 h-7 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 font-mono-tabular text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-2 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setModal('none');
                      onStartNight(7, true);
                    }}
                    className="px-7 py-3 bg-red-700 hover:bg-red-600 text-white font-display text-2xl font-bold tracking-wider cursor-pointer transition-colors"
                  >
                    READY · START CUSTOM NIGHT
                  </button>
                </div>
              </div>
            )}

            {modal === 'settings' && (
              <SettingsPanel
                saveData={saveData}
                onUpdateSave={onUpdateSave}
                onResetProgress={onResetProgress}
                showResetProgress
              />
            )}

            {modal === 'credits' && (
              <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
                <p>
                  A complete playable HTML5 Canvas & Web Audio API survival-horror
                  game recreation inspired by Five Nights at Freddy&apos;s 2.
                </p>
                <p className="text-zinc-400">
                  All 2D restaurant environments, 12 security cameras, mechanical
                  animatronic renders, AI state machines, and synthesized soundscapes
                  run locally in your browser with zero external asset dependencies.
                </p>
                <div className="bg-zinc-900 border border-zinc-800 p-4 font-mono-tabular text-xs text-zinc-400">
                  ORIGINAL CONCEPT INSPIRATION: SCOTT CAWTHON (FNAF 2) · BROWSER ENGINE: HTML5 CANVAS 2D & WEB AUDIO API
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface MenuButtonProps {
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  onClick: () => void;
}

const MenuButton: React.FC<MenuButtonProps> = ({
  icon,
  label,
  sublabel,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group w-full flex items-center justify-between px-4 py-3 bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-500 text-left transition-all duration-150 cursor-pointer"
  >
    <div className="flex items-center gap-3">
      <span className="text-zinc-500 group-hover:text-zinc-200 transition-colors">
        {icon}
      </span>
      <span className="font-display text-2xl font-bold tracking-wider text-zinc-200 group-hover:text-white group-hover:translate-x-1 transition-all">
        {label}
      </span>
    </div>
    <span className="font-mono-tabular text-[11px] text-zinc-500 group-hover:text-zinc-300">
      {sublabel}
    </span>
  </button>
);
