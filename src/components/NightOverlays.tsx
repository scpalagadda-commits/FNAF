import React, { useEffect, useState } from 'react';
import { RotateCcw, Home, ArrowRight, ShieldAlert, CheckCircle2, Flame } from 'lucide-react';
import { GameId } from '../game/types';

interface NightIntroProps {
  gameId: GameId;
  nightNumber: number;
  isCustomNight: boolean;
}

const GAME_TITLES: Record<GameId, string> = {
  [GameId.FNAF1]: "FREDDY FAZBEAR'S PIZZA · 1993",
  [GameId.FNAF2]: "FREDDY FAZBEAR'S PIZZA · 1987",
  [GameId.FNAF3]: "FAZBEAR'S FRIGHT · THE HORROR ATTRACTION",
};

export const NightIntroScreen: React.FC<NightIntroProps> = ({
  gameId,
  nightNumber,
  isCustomNight,
}) => {
  const label = isCustomNight
    ? 'Custom Night'
    : nightNumber === 6
    ? 'Night 6 · Overtime'
    : `Night ${nightNumber}`;

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center text-center px-6 z-50">
      <p className="font-mono-tabular text-zinc-500 text-xs tracking-[0.28em] mb-2">
        {GAME_TITLES[gameId]}
      </p>
      <p className="font-mono-tabular text-zinc-400 text-sm tracking-[0.28em] mb-3">
        12:00 AM
      </p>
      <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-wider text-zinc-100 mb-3">
        {label.toUpperCase()}
      </h1>
      <p className="text-sm text-zinc-400 max-w-md">
        {isCustomNight
          ? 'Custom AI configuration active. Survive until 6:00 AM.'
          : 'Survive until 6:00 AM.'}
      </p>
    </div>
  );
};

interface VictoryScreenProps {
  gameId: GameId;
  nightNumber: number;
  isCustomNight: boolean;
  onContinueNextNight: () => void;
  onMainMenu: () => void;
}

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  gameId,
  nightNumber,
  isCustomNight,
  onContinueNextNight,
  onMainMenu,
}) => {
  const [showSix, setShowSix] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSix(true), 650);
    return () => window.clearTimeout(timer);
  }, []);

  const hasNextNight = !isCustomNight && nightNumber < 6;
  const isFnaf3Ending = gameId === GameId.FNAF3 && nightNumber >= 5 && !isCustomNight;

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center px-6 z-50">
      <div className="crt-scanlines absolute inset-0 opacity-40" />
      <div className="relative z-10 flex flex-col items-center text-center max-w-lg">
        <div
          className={`flex items-center gap-2 mb-4 ${
            isFnaf3Ending ? 'text-amber-400' : 'text-emerald-400'
          }`}
        >
          {isFnaf3Ending ? (
            <Flame className="w-6 h-6" />
          ) : (
            <CheckCircle2 className="w-6 h-6" />
          )}
          <span className="font-mono-tabular text-xs tracking-widest">
            {isFnaf3Ending ? 'THE END · EXTRAS UNLOCKED' : 'SHIFT COMPLETED'}
          </span>
        </div>

        <div className="font-display text-7xl sm:text-8xl font-extrabold tracking-widest text-white mb-2 transition-all duration-500">
          {showSix ? '6:00 AM' : '5:59 AM'}
        </div>

        <p className="text-zinc-300 text-base mb-4">
          {isCustomNight
            ? 'You survived the Custom Night shift.'
            : `You survived Night ${nightNumber}.`}
        </p>

        {isFnaf3Ending && (
          <div className="bg-zinc-950/90 border border-amber-900/70 p-4 mb-6 text-left text-xs font-mono-tabular text-amber-100/90 leading-relaxed">
            LOCAL HORROR ATTRACTION BURNS TO THE GROUND — Faulty wiring is suspected as the cause of the fire that destroyed Fazbear&apos;s Fright overnight. Whatever survived inside remains unaccounted for...
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4">
          {hasNextNight && (
            <button
              type="button"
              onClick={onContinueNextNight}
              className="px-6 py-3 bg-zinc-100 hover:bg-white text-zinc-950 font-display text-xl font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>START NIGHT {nightNumber + 1}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onMainMenu}
            className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-600 text-zinc-100 font-display text-xl font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Home className="w-5 h-5" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverScreenProps {
  attackerName: string;
  deathTip: string;
  nightNumber: number;
  isCustomNight: boolean;
  onRetry: () => void;
  onMainMenu: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  attackerName,
  deathTip,
  nightNumber,
  isCustomNight,
  onRetry,
  onMainMenu,
}) => {
  const shiftName = isCustomNight ? 'Custom Night' : `Night ${nightNumber}`;

  return (
    <div className="fixed inset-0 bg-[#050507] flex flex-col items-center justify-center px-6 z-50">
      <div className="crt-scanlines absolute inset-0 opacity-60" />
      <div className="relative z-10 max-w-xl w-full bg-zinc-950/90 border border-zinc-800 p-8 text-center">
        <div className="flex items-center justify-center gap-2 text-red-500 mb-3">
          <ShieldAlert className="w-6 h-6" />
          <span className="font-mono-tabular text-xs tracking-[0.2em]">
            TRANSMISSION LOST · {shiftName.toUpperCase()}
          </span>
        </div>

        <h1 className="font-display text-6xl sm:text-7xl font-extrabold tracking-wider text-red-500 mb-2">
          GAME OVER
        </h1>

        <p className="font-mono-tabular text-sm text-zinc-300 mb-6">
          Terminated by <span className="text-white font-semibold">{attackerName}</span>
        </p>

        <div className="bg-zinc-900/90 border border-zinc-800 p-4 mb-8 text-left">
          <p className="font-mono-tabular text-xs text-zinc-400 mb-1">
            SECURITY NOTE
          </p>
          <p className="text-sm text-zinc-200 leading-relaxed">
            {deathTip}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onRetry}
            className="px-6 py-3 bg-red-700 hover:bg-red-600 text-white font-display text-xl font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            <span>RETRY SHIFT</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-600 text-zinc-100 font-display text-xl font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Home className="w-5 h-5" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
