import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Gamepad2,
  Info,
  Keyboard,
  Play,
  RotateCcw,
  Settings,
  Sliders,
  Star,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  ANIMATRONIC_NAMES,
  CUSTOM_NIGHT_PRESETS,
} from '../game/constants';
import { getHalfResNoiseCanvas } from '../game/textures';
import {
  AnimatronicId,
  Fnaf1CustomLevels,
  GameId,
  SaveData,
} from '../game/types';
import { Fnaf3MinigamesModal } from '../games/fnaf3/Fnaf3MinigamesModal';
import { SettingsPanel } from './SettingsPanel';

interface GameSelectionMenuProps {
  saveData: SaveData;
  onStartGame: (gameId: GameId, nightNumber: number, isCustomNight: boolean) => void;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onResetProgress: (gameId?: GameId) => void;
}

const FNAF2_ORDER: AnimatronicId[] = [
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

export const GameSelectionMenu: React.FC<GameSelectionMenuProps> = ({
  saveData,
  onStartGame,
  onUpdateSave,
  onResetProgress,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [modal, setModal] = useState<
    | 'none'
    | 'settings'
    | 'controls'
    | 'credits'
    | 'fnaf1_nights'
    | 'fnaf1_custom'
    | 'fnaf2_nights'
    | 'fnaf2_custom'
    | 'fnaf3_nights'
    | 'fnaf3_extras'
  >('none');

  // Lightweight 20fps background flicker canvas
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let raf = 0;
    let lastDraw = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < 48) return; // ~20fps menu cap = zero idle lag
      lastDraw = now;

      const t = now / 1000;
      const w = canvas.width;
      const h = canvas.height;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#04060d');
      bgGrad.addColorStop(0.55, '#090b12');
      bgGrad.addColorStop(1, '#120608');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle moving horizontal scan glitch
      if (Math.random() < 0.25) {
        const y = (Math.random() * h) | 0;
        ctx.fillStyle = 'rgba(220, 38, 38, 0.06)';
        ctx.fillRect(0, y, w, 6 + ((Math.random() * 14) | 0));
      }

      if (!saveData.display.performanceMode && !saveData.display.reducedFlashing) {
        ctx.save();
        ctx.globalAlpha = 0.14 + Math.sin(t * 2.5) * 0.03;
        ctx.drawImage(
          getHalfResNoiseCanvas(),
          (Math.random() * 64) | 0,
          (Math.random() * 64) | 0,
          720,
          405,
          0,
          0,
          w,
          h
        );
        ctx.restore();
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [saveData.display.performanceMode, saveData.display.reducedFlashing]);

  const openModal = (next: typeof modal) => {
    soundEngine.init();
    soundEngine.playClick(640);
    setModal(next);
  };

  return (
    <div className="relative w-screen h-screen bg-[#04060c] overflow-y-auto overflow-x-hidden select-none text-zinc-100">
      {/* Throttled Eerie Backdrop Canvas */}
      <canvas
        ref={bgCanvasRef}
        width={960}
        height={540}
        className="fixed inset-0 w-full h-full object-cover pointer-events-none"
      />

      {!saveData.display.performanceMode && (
        <div className="crt-scanlines fixed inset-0 pointer-events-none opacity-35" />
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-6 sm:py-8 min-h-screen flex flex-col justify-between">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-red-500 font-mono-tabular text-xs tracking-[0.25em] mb-1">
              <span>SURVIVAL HORROR COLLECTION · VOL. I–III</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wider text-white">
              FIVE NIGHTS AT FREDDY&apos;S
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openModal('controls')}
              className="px-3.5 py-2 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
              <span>CONTROLS</span>
            </button>
            <button
              type="button"
              onClick={() => openModal('settings')}
              className="px-3.5 py-2 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>SETTINGS</span>
            </button>
            <button
              type="button"
              onClick={() => openModal('credits')}
              className="px-3.5 py-2 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Info className="w-4 h-4" />
              <span>CREDITS</span>
            </button>
          </div>
        </header>

        {/* Three Game Selection Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 my-6">
          {/* CARD 1: FNAF 1 */}
          <article className="bg-[#120d09]/95 border-2 border-amber-800/70 hover:border-amber-500 transition-colors flex flex-col justify-between shadow-2xl overflow-hidden">
            <div>
              {/* Custom SVG Office Silhouette Artwork (1993: Two Doors + Classic Freddy) */}
              <div className="relative h-44 bg-gradient-to-b from-[#1f160d] via-[#2c1f12] to-[#0d0906] border-b border-amber-900/60 overflow-hidden">
                <svg viewBox="0 0 400 180" className="w-full h-full">
                  <rect width="400" height="180" fill="none" />
                  {/* Left & Right Door Frames */}
                  <rect x="20" y="25" width="70" height="145" fill="#070504" stroke="#52402b" strokeWidth="4" />
                  <rect x="310" y="25" width="70" height="145" fill="#070504" stroke="#52402b" strokeWidth="4" />
                  {/* Yellow warning stripes on metal doors */}
                  <rect x="24" y="29" width="62" height="58" fill="#2e2d2c" />
                  <rect x="314" y="29" width="62" height="58" fill="#2e2d2c" />
                  {/* Classic Bear Silhouette + glowing eyes in Left Doorway */}
                  <circle cx="55" cy="110" r="20" fill="#17110c" />
                  <circle cx="38" cy="94" r="6" fill="#17110c" />
                  <circle cx="72" cy="94" r="6" fill="#17110c" />
                  <rect x="46" y="80" width="18" height="11" fill="#090705" />
                  <circle cx="49" cy="108" r="2.2" fill="#fde047" />
                  <circle cx="61" cy="108" r="2.2" fill="#fde047" />
                  {/* Center Desk & Fan */}
                  <rect x="115" y="128" width="170" height="52" fill="#22170e" />
                  <circle cx="200" cy="110" r="18" fill="none" stroke="#5c4731" strokeWidth="2.5" />
                  <rect x="197" y="110" width="6" height="22" fill="#3b2f23" />
                </svg>
                <div className="absolute top-3 left-3 px-2.5 py-0.5 bg-amber-950/90 border border-amber-600/80 font-mono-tabular text-[11px] text-amber-200">
                  1993 · CLASSIC
                </div>
                {saveData.fnaf1.completedNights.includes(5) && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 text-amber-300">
                    <Star className="w-4 h-4 fill-amber-400" />
                  </div>
                )}
              </div>

              <div className="p-5">
                <h2 className="font-display text-3xl font-bold tracking-wider text-amber-100">
                  FIVE NIGHTS AT FREDDY&apos;S
                </h2>
                <p className="font-mono-tabular text-xs text-amber-400/80 mt-0.5 mb-3">
                  FREDDY FAZBEAR&apos;S PIZZA · POWER &amp; DOORS
                </p>
                <p className="text-sm text-zinc-300 leading-relaxed mb-4">
                  Manage your power. Monitor the cameras. Survive the night.
                </p>
                <div className="font-mono-tabular text-xs text-zinc-400 mb-4">
                  Unlocked Shift: <span className="text-amber-300 font-bold">Night {saveData.fnaf1.unlockedNight}</span>
                  {saveData.fnaf1.completedNights.length > 0 && (
                    <span> · Cleared: {saveData.fnaf1.completedNights.join(', ')}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 pt-0 space-y-2.5">
              <button
                type="button"
                onClick={() => onStartGame(GameId.FNAF1, saveData.fnaf1.unlockedNight, false)}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-display text-2xl font-extrabold tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>PLAY FNAF 1</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onStartGame(GameId.FNAF1, 1, false)}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-zinc-200 cursor-pointer"
                >
                  New Game
                </button>
                <button
                  type="button"
                  onClick={() => openModal('fnaf1_nights')}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-zinc-200 cursor-pointer"
                >
                  Nights 1–6
                </button>
                <button
                  type="button"
                  onClick={() => openModal('fnaf1_custom')}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-amber-200 cursor-pointer"
                >
                  Custom Night
                </button>
              </div>
            </div>
          </article>

          {/* CARD 2: FNAF 2 */}
          <article className="bg-[#0a0f18]/95 border-2 border-sky-800/70 hover:border-sky-400 transition-colors flex flex-col justify-between shadow-2xl overflow-hidden">
            <div>
              {/* Custom SVG Restaurant Artwork (1987: Dark Hallway + Side Vents + Music Box + Toy Silhouette) */}
              <div className="relative h-44 bg-gradient-to-b from-[#0c1424] via-[#12182b] to-[#070910] border-b border-sky-900/60 overflow-hidden">
                <svg viewBox="0 0 400 180" className="w-full h-full">
                  {/* Center Dark Hallway */}
                  <rect x="135" y="18" width="130" height="120" fill="#040509" stroke="#334155" strokeWidth="4" />
                  {/* Left & Right Vent Openings */}
                  <rect x="18" y="88" width="76" height="62" fill="#070a10" stroke="#475569" strokeWidth="3" />
                  <rect x="306" y="88" width="76" height="62" fill="#070a10" stroke="#475569" strokeWidth="3" />
                  {/* Toy Silhouette in Center Hall */}
                  <ellipse cx="200" cy="78" rx="18" ry="20" fill="#182032" />
                  <circle cx="192" cy="74" r="2.2" fill="#f8fafc" />
                  <circle cx="208" cy="74" r="2.2" fill="#f8fafc" />
                  <circle cx="187" cy="83" r="4" fill="#dc2626" opacity="0.7" />
                  <circle cx="213" cy="83" r="4" fill="#dc2626" opacity="0.7" />
                  {/* Desk + Music Box */}
                  <rect x="108" y="132" width="184" height="48" fill="#161b26" />
                  <rect x="126" y="114" width="38" height="24" fill="#6b21a8" stroke="#c084fc" strokeWidth="1.5" />
                  <circle cx="145" cy="126" r="5" fill="#fde047" />
                </svg>
                <div className="absolute top-3 left-3 px-2.5 py-0.5 bg-sky-950/90 border border-sky-500/80 font-mono-tabular text-[11px] text-sky-200">
                  1987 · GRAND REOPENING
                </div>
                {saveData.completedNights.includes(5) && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 text-sky-300">
                    <Star className="w-4 h-4 fill-sky-400" />
                  </div>
                )}
              </div>

              <div className="p-5">
                <h2 className="font-display text-3xl font-bold tracking-wider text-sky-100">
                  FIVE NIGHTS AT FREDDY&apos;S 2
                </h2>
                <p className="font-mono-tabular text-xs text-sky-400/80 mt-0.5 mb-3">
                  NEW &amp; IMPROVED FREDDY FAZBEAR&apos;S · VENTS &amp; MASK
                </p>
                <p className="text-sm text-zinc-300 leading-relaxed mb-4">
                  Watch the vents. Wind the music box. Keep the flashlight ready.
                </p>
                <div className="font-mono-tabular text-xs text-zinc-400 mb-4">
                  Unlocked Shift: <span className="text-sky-300 font-bold">Night {saveData.unlockedNight}</span>
                  {saveData.completedNights.length > 0 && (
                    <span> · Cleared: {saveData.completedNights.join(', ')}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 pt-0 space-y-2.5">
              <button
                type="button"
                onClick={() => onStartGame(GameId.FNAF2, saveData.unlockedNight, false)}
                className="w-full py-3 bg-sky-500 hover:bg-sky-400 text-zinc-950 font-display text-2xl font-extrabold tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>PLAY FNAF 2</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onStartGame(GameId.FNAF2, 1, false)}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-zinc-200 cursor-pointer"
                >
                  New Game
                </button>
                <button
                  type="button"
                  onClick={() => openModal('fnaf2_nights')}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-zinc-200 cursor-pointer"
                >
                  Nights 1–6
                </button>
                <button
                  type="button"
                  onClick={() => openModal('fnaf2_custom')}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-sky-200 cursor-pointer"
                >
                  Custom Night
                </button>
              </div>
            </div>
          </article>

          {/* CARD 3: FNAF 3 */}
          <article className="bg-[#0c1208]/95 border-2 border-lime-800/70 hover:border-lime-400 transition-colors flex flex-col justify-between shadow-2xl overflow-hidden">
            <div>
              {/* Custom SVG Attraction Artwork (Sickly Green + Springtrap Silhouette + Rusted Pipes) */}
              <div className="relative h-44 bg-gradient-to-b from-[#131d0b] via-[#1f2912] to-[#080b05] border-b border-lime-900/60 overflow-hidden">
                <svg viewBox="0 0 400 180" className="w-full h-full">
                  {/* Attraction Window */}
                  <rect x="65" y="22" width="235" height="105" fill="#070a04" stroke="#364222" strokeWidth="5" />
                  <line x1="182" y1="22" x2="182" y2="127" stroke="#283119" strokeWidth="6" />
                  {/* Rusted Pipe Silhouette */}
                  <rect x="65" y="38" width="235" height="9" fill="#2c351c" />
                  <rect x="318" y="32" width="60" height="140" fill="#060804" stroke="#364222" strokeWidth="4" />
                  {/* Springtrap Silhouette in Window */}
                  <ellipse cx="145" cy="84" rx="22" ry="23" fill="#2a3118" />
                  <rect x="131" y="42" width="10" height="26" rx="4" fill="#2a3118" />
                  <rect x="150" y="52" width="10" height="15" rx="3" fill="#2a3118" />
                  <circle cx="137" cy="80" r="3" fill="#ecfccb" />
                  <circle cx="153" cy="80" r="3" fill="#ecfccb" />
                  {/* Desk */}
                  <rect x="45" y="132" width="270" height="48" fill="#171d0e" />
                </svg>
                <div className="absolute top-3 left-3 px-2.5 py-0.5 bg-lime-950/90 border border-lime-600/80 font-mono-tabular text-[11px] text-lime-200">
                  30 YEARS LATER · HORROR ATTRACTION
                </div>
                {saveData.fnaf3.completedNights.includes(5) && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 text-lime-300">
                    <Star className="w-4 h-4 fill-lime-400" />
                  </div>
                )}
              </div>

              <div className="p-5">
                <h2 className="font-display text-3xl font-bold tracking-wider text-lime-100">
                  FIVE NIGHTS AT FREDDY&apos;S 3
                </h2>
                <p className="font-mono-tabular text-xs text-lime-400/80 mt-0.5 mb-3">
                  FAZBEAR&apos;S FRIGHT · AUDIO LURES &amp; REBOOTS
                </p>
                <p className="text-sm text-zinc-300 leading-relaxed mb-4">
                  Track the threat. Manage system failures. Survive the attraction.
                </p>
                <div className="font-mono-tabular text-xs text-zinc-400 mb-4">
                  Unlocked Shift: <span className="text-lime-300 font-bold">Night {saveData.fnaf3.unlockedNight}</span>
                  {saveData.fnaf3.completedNights.length > 0 && (
                    <span> · Cleared: {saveData.fnaf3.completedNights.join(', ')}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 pt-0 space-y-2.5">
              <button
                type="button"
                onClick={() => onStartGame(GameId.FNAF3, saveData.fnaf3.unlockedNight, false)}
                className="w-full py-3 bg-lime-500 hover:bg-lime-400 text-zinc-950 font-display text-2xl font-extrabold tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>PLAY FNAF 3</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onStartGame(GameId.FNAF3, 1, false)}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-zinc-200 cursor-pointer"
                >
                  New Game
                </button>
                <button
                  type="button"
                  onClick={() => openModal('fnaf3_nights')}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-zinc-200 cursor-pointer"
                >
                  Nights 1–6
                </button>
                <button
                  type="button"
                  onClick={() => openModal('fnaf3_extras')}
                  className="py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tabular text-lime-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Extras</span>
                </button>
              </div>
            </div>
          </article>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-900 pt-4 font-mono-tabular text-xs text-zinc-500">
          <span>FNAF 1–3 Collection · Separate saves &amp; authentic mechanics per game</span>
          <span>Tip: Enable Performance Mode in Settings on slower devices</span>
        </footer>
      </div>

      {/* NIGHT PICKERS FOR FNAF 1 / 2 / 3 */}
      {(modal === 'fnaf1_nights' || modal === 'fnaf2_nights' || modal === 'fnaf3_nights') && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-5">
          <div className="bg-zinc-950 border border-zinc-700 max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="font-display text-2xl font-bold tracking-wider">
                {modal === 'fnaf1_nights'
                  ? 'FNAF 1 · SELECT NIGHT'
                  : modal === 'fnaf2_nights'
                  ? 'FNAF 2 · SELECT NIGHT'
                  : 'FNAF 3 · SELECT NIGHT'}
              </h3>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-1.5 bg-zinc-900 border border-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5, 6].map((n) => {
                const gameId =
                  modal === 'fnaf1_nights'
                    ? GameId.FNAF1
                    : modal === 'fnaf2_nights'
                    ? GameId.FNAF2
                    : GameId.FNAF3;
                const completed =
                  gameId === GameId.FNAF1
                    ? saveData.fnaf1.completedNights.includes(n)
                    : gameId === GameId.FNAF2
                    ? saveData.completedNights.includes(n)
                    : saveData.fnaf3.completedNights.includes(n);
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setModal('none');
                      onStartGame(gameId, n, false);
                    }}
                    className="w-full px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 flex items-center justify-between font-mono-tabular text-sm cursor-pointer"
                  >
                    <span>
                      {n === 6 ? 'Night 6 (Overtime / Nightmare)' : `Night ${n}`}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-zinc-400">
                      {completed && <span className="text-emerald-400">CLEARED</span>}
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* FNAF 1 CUSTOM NIGHT MODAL */}
      {modal === 'fnaf1_custom' && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-5">
          <div className="bg-zinc-950 border border-amber-800 max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                <h3 className="font-display text-2xl font-bold tracking-wider">
                  FNAF 1 · CUSTOM NIGHT (4/20)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-1.5 bg-zinc-900 border border-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              {(['FREDDY', 'BONNIE', 'CHICA', 'FOXY'] as (keyof Fnaf1CustomLevels)[]).map((id) => (
                <div key={id} className="bg-zinc-900/90 border border-zinc-800 p-3">
                  <div className="flex justify-between font-mono-tabular text-xs mb-1.5">
                    <span>{id}</span>
                    <span className="text-amber-300 font-bold">
                      AI {saveData.fnaf1.customNightLevels[id]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={saveData.fnaf1.customNightLevels[id]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onUpdateSave((prev) => ({
                        ...prev,
                        fnaf1: {
                          ...prev.fnaf1,
                          customNightLevels: { ...prev.fnaf1.customNightLevels, [id]: val },
                        },
                      }));
                    }}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onUpdateSave((prev) => ({
                    ...prev,
                    fnaf1: {
                      ...prev.fnaf1,
                      customNightLevels: { FREDDY: 20, BONNIE: 20, CHICA: 20, FOXY: 20 },
                    },
                  }))
                }
                className="px-3.5 py-2 bg-zinc-900 border border-zinc-700 text-xs font-mono-tabular text-amber-300 cursor-pointer"
              >
                SET 4/20 MODE
              </button>
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  onStartGame(GameId.FNAF1, 7, true);
                }}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-display text-xl font-bold tracking-wider cursor-pointer"
              >
                START CUSTOM NIGHT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FNAF 2 CUSTOM NIGHT MODAL */}
      {modal === 'fnaf2_custom' && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-5">
          <div className="bg-zinc-950 border border-sky-800 max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="font-display text-2xl font-bold tracking-wider text-sky-100">
                FNAF 2 · CUSTOM NIGHT
              </h3>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-1.5 bg-zinc-900 border border-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 mb-5">
              {FNAF2_ORDER.map((id) => (
                <div key={id} className="bg-zinc-900/90 border border-zinc-800 p-2.5">
                  <div className="flex justify-between font-mono-tabular text-xs mb-1">
                    <span className="truncate">{ANIMATRONIC_NAMES[id]}</span>
                    <span className="text-sky-300 font-bold">
                      {saveData.customNightLevels[id]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={saveData.customNightLevels[id]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onUpdateSave((prev) => ({
                        ...prev,
                        customNightLevels: { ...prev.customNightLevels, [id]: val },
                      }));
                    }}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              {CUSTOM_NIGHT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdateSave((prev) => ({
                      ...prev,
                      customNightLevels: { ...preset.levels },
                    }))
                  }
                  className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 font-mono-tabular text-xs cursor-pointer"
                >
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  onStartGame(GameId.FNAF2, 7, true);
                }}
                className="px-6 py-2.5 bg-sky-500 hover:bg-sky-400 text-zinc-950 font-display text-xl font-bold tracking-wider cursor-pointer"
              >
                START FNAF 2 CUSTOM NIGHT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS & CONTROLS MODAL */}
      {(modal === 'settings' || modal === 'controls') && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-5">
          <div className="bg-zinc-950 border border-zinc-800 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-5">
              <h2 className="font-display text-3xl font-bold tracking-wider">
                {modal === 'controls' ? 'CONTROLS & SETTINGS' : 'COLLECTION SETTINGS'}
              </h2>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-2 bg-zinc-900 border border-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <SettingsPanel
              saveData={saveData}
              onUpdateSave={onUpdateSave}
              onResetProgress={() => onResetProgress()}
              showResetProgress={false}
            />

            {/* Per-game Save Reset Controls */}
            <div className="mt-6 pt-5 border-t border-zinc-800">
              <h3 className="font-mono-tabular text-xs text-zinc-400 mb-3">
                RESET SAVED NIGHT PROGRESS (PER GAME OR ALL)
              </h3>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onResetProgress(GameId.FNAF1)}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-red-950/60 border border-zinc-700 hover:border-red-600 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET FNAF 1</span>
                </button>
                <button
                  type="button"
                  onClick={() => onResetProgress(GameId.FNAF2)}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-red-950/60 border border-zinc-700 hover:border-red-600 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET FNAF 2</span>
                </button>
                <button
                  type="button"
                  onClick={() => onResetProgress(GameId.FNAF3)}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-red-950/60 border border-zinc-700 hover:border-red-600 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET FNAF 3</span>
                </button>
                <button
                  type="button"
                  onClick={() => onResetProgress()}
                  className="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 border border-red-600 text-red-100 font-mono-tabular text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET ALL PROGRESS</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREDITS MODAL */}
      {modal === 'credits' && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-5">
          <div className="bg-zinc-950 border border-zinc-800 max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="font-display text-2xl font-bold tracking-wider">CREDITS &amp; ARCHIVE</h3>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-1.5 bg-zinc-900 border border-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed mb-4">
              Original procedural survival-horror web tribute featuring three mechanically independent chapters: FNAF 1 (Power &amp; Steel Doors), FNAF 2 (Vents, Flashlight &amp; Desk/CAM 11 Music Box), and FNAF 3 (Audio Lures, Vent Seals &amp; System Reboots).
            </p>
            <p className="font-mono-tabular text-xs text-zinc-500">
              All visuals and Web Audio FX are procedurally rendered in-browser using HTML5 Canvas 2D with offscreen caching and Performance Mode support.
            </p>
          </div>
        </div>
      )}

      {/* FNAF 3 EXTRAS / MINIGAMES MODAL */}
      {modal === 'fnaf3_extras' && (
        <Fnaf3MinigamesModal
          extrasUnlocked={saveData.fnaf3.extrasUnlocked}
          onClose={() => setModal('none')}
        />
      )}
    </div>
  );
};
