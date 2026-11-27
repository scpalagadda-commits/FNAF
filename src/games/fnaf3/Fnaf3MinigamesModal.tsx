import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../../game/audio';

interface Fnaf3MinigamesModalProps {
  extrasUnlocked: boolean;
  onClose: () => void;
}

type MiniId = 'BB_AIR' | 'STAGE_01' | 'HAPPIEST_DAY';

export const Fnaf3MinigamesModal: React.FC<Fnaf3MinigamesModalProps> = ({
  extrasUnlocked,
  onClose,
}) => {
  const [mini, setMini] = useState<MiniId>('BB_AIR');
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const playerRef = useRef({ x: 80, y: 220, vx: 0, vy: 0 });
  const itemsRef = useRef<{ x: number; y: number; collected: boolean }[]>([]);

  const resetMini = (id: MiniId) => {
    setMini(id);
    setScore(0);
    setWon(false);
    playerRef.current = { x: 70, y: 220, vx: 0, vy: 0 };
    if (id === 'BB_AIR') {
      itemsRef.current = [
        { x: 160, y: 120, collected: false },
        { x: 260, y: 180, collected: false },
        { x: 360, y: 95, collected: false },
        { x: 460, y: 165, collected: false },
      ];
    } else if (id === 'STAGE_01') {
      itemsRef.current = [
        { x: 180, y: 220, collected: false },
        { x: 310, y: 220, collected: false },
        { x: 440, y: 220, collected: false },
      ];
    } else {
      itemsRef.current = [{ x: 450, y: 215, collected: false }];
    }
  };

  useEffect(() => {
    resetMini(mini);
  }, []);

  useEffect(() => {
    const keys = { left: false, right: false, up: false, down: false };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const p = playerRef.current;
      const spd = 175;
      p.x = Math.max(24, Math.min(516, p.x + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * spd * dt));
      p.y = Math.max(40, Math.min(250, p.y + ((keys.down ? 1 : 0) - (keys.up ? 1 : 0)) * spd * dt));

      let got = 0;
      for (const item of itemsRef.current) {
        if (!item.collected && Math.hypot(item.x - p.x, item.y - p.y) < 26) {
          item.collected = true;
          soundEngine.playClick(920);
        }
        if (item.collected) got++;
      }
      setScore(got);
      if (got === itemsRef.current.length && itemsRef.current.length > 0) {
        setWon(true);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d', { alpha: false });
      if (ctx) {
        // Retro 8-bit CRT backdrop
        ctx.fillStyle = mini === 'BB_AIR' ? '#0d192e' : mini === 'STAGE_01' ? '#1e160d' : '#09090b';
        ctx.fillRect(0, 0, 540, 290);

        // Pixelated scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        for (let y = 0; y < 290; y += 6) ctx.fillRect(0, y, 540, 2);

        // Floor
        ctx.fillStyle = mini === 'BB_AIR' ? '#1c3b20' : '#2a241c';
        ctx.fillRect(0, 245, 540, 45);

        // Targets
        for (const item of itemsRef.current) {
          if (item.collected) continue;
          if (mini === 'BB_AIR') {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(item.x - 10, item.y - 12, 20, 22);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(item.x - 6, item.y - 8, 6, 6);
          } else if (mini === 'STAGE_01') {
            ctx.fillStyle = '#eab308';
            ctx.fillRect(item.x - 9, item.y - 16, 18, 22);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(item.x - 5, item.y - 10, 4, 4);
            ctx.fillRect(item.x + 2, item.y - 10, 4, 4);
          } else {
            // Cake table
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(item.x - 16, item.y - 12, 32, 18);
            ctx.fillStyle = '#ec4899';
            ctx.fillRect(item.x - 16, item.y - 16, 32, 6);
          }
        }

        // Player sprite (8-bit block character)
        ctx.fillStyle =
          mini === 'BB_AIR' ? '#3b82f6' : mini === 'STAGE_01' ? '#eab308' : '#e4e4e7';
        ctx.fillRect(p.x - 12, p.y - 24, 24, 34);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(p.x - 6, p.y - 18, 4, 4);
        ctx.fillRect(p.x + 2, p.y - 18, 4, 4);

        if (got === itemsRef.current.length) {
          ctx.fillStyle = '#a3e635';
          ctx.font = 'bold 20px monospace';
          ctx.fillText(
            mini === 'HAPPIEST_DAY' ? 'SOULS FREED — HAPPIEST DAY' : 'MEMORY RESTORED!',
            115,
            52
          );
        }
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mini]);

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-5">
      <div className="bg-zinc-950 border-2 border-lime-800/80 max-w-2xl w-full p-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-lime-400" />
            <h2 className="font-display text-2xl font-bold text-lime-200 tracking-wider">
              FAZBEAR&apos;S FRIGHT · ARCADE MINIGAMES & EXTRAS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-zinc-900 border border-zinc-700 text-zinc-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => resetMini('BB_AIR')}
            className={`px-3 py-1.5 font-mono-tabular text-xs border cursor-pointer ${
              mini === 'BB_AIR'
                ? 'bg-lime-500 text-black border-lime-200 font-bold'
                : 'bg-zinc-900 text-zinc-300 border-zinc-700'
            }`}
          >
            BB&apos;S AIR ADVENTURE
          </button>
          <button
            type="button"
            onClick={() => resetMini('STAGE_01')}
            className={`px-3 py-1.5 font-mono-tabular text-xs border cursor-pointer ${
              mini === 'STAGE_01'
                ? 'bg-lime-500 text-black border-lime-200 font-bold'
                : 'bg-zinc-900 text-zinc-300 border-zinc-700'
            }`}
          >
            STAGE 01
          </button>
          <button
            type="button"
            onClick={() => resetMini('HAPPIEST_DAY')}
            className={`px-3 py-1.5 font-mono-tabular text-xs border cursor-pointer ${
              mini === 'HAPPIEST_DAY'
                ? 'bg-lime-500 text-black border-lime-200 font-bold'
                : 'bg-zinc-900 text-zinc-300 border-zinc-700'
            }`}
          >
            HAPPIEST DAY
          </button>
          <button
            type="button"
            onClick={() => resetMini(mini)}
            className="ml-auto px-3 py-1.5 font-mono-tabular text-xs bg-zinc-900 border border-zinc-700 text-zinc-300 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET</span>
          </button>
        </div>

        <div className="bg-black border border-lime-900/60 p-2 flex justify-center">
          <canvas ref={canvasRef} width={540} height={290} className="w-full max-w-[540px] h-auto" />
        </div>

        <div className="mt-4 flex items-center justify-between font-mono-tabular text-xs text-zinc-400">
          <span>Move with [W][A][S][D] or Arrow Keys · Progress: {score}</span>
          {extrasUnlocked ? (
            <span className="text-lime-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              NIGHT 5 EXTRAS VERIFIED
            </span>
          ) : (
            <span>Complete FNAF 3 Night 5 for ending archive</span>
          )}
          {won && <span className="text-emerald-400 font-bold">CLEAR!</span>}
        </div>
      </div>
    </div>
  );
};
