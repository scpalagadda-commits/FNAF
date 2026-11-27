import React from 'react';
import { Disc3, AlertTriangle, Video, X } from 'lucide-react';
import { CAMERA_ORDER, CAMERAS } from '../game/constants';
import { CameraId, GameSnapshot } from '../game/types';

interface CameraMapOverlayProps {
  snapshot: GameSnapshot;
  onSelectCamera: (cam: CameraId) => void;
  onWindStart: () => void;
  onWindEnd: () => void;
  onCloseMonitor: () => void;
}

export const CameraMapOverlay: React.FC<CameraMapOverlayProps> = ({
  snapshot,
  onSelectCamera,
  onWindStart,
  onWindEnd,
  onCloseMonitor,
}) => {
  const activeCam = CAMERAS[snapshot.selectedCamera];
  const isCam11 = snapshot.selectedCamera === CameraId.CAM_11;
  const musicPct = Math.round(snapshot.musicBoxLevel);
  const isCritical = musicPct <= 20;
  const isLow = musicPct <= 40;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-5 sm:p-7">
      {/* Top Row: Live recording badge & Music Box Status */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto bg-black/75 border border-zinc-700/70 px-3.5 py-2 flex items-center gap-3">
          <Video className="w-4 h-4 text-red-500" />
          <div className="font-mono-tabular text-xs sm:text-sm tracking-wider text-zinc-200">
            <span>{activeCam.code}</span>
            <span className="mx-2 text-zinc-500">/</span>
            <span className="font-semibold text-white">{activeCam.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {snapshot.musicBoxLevel < 40 && (
            <div
              className={`px-3 py-1.5 border text-xs font-mono-tabular flex items-center gap-2 ${
                isCritical
                  ? 'bg-red-950/90 border-red-500 text-red-200'
                  : 'bg-amber-950/85 border-amber-500 text-amber-200'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">
                {snapshot.puppetStage === 3
                  ? 'MUSIC BOX EMPTY!'
                  : `MUSIC BOX LOW · ${musicPct}%`}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onCloseMonitor}
            className="pointer-events-auto px-3 py-1.5 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-600 text-zinc-200 text-xs font-mono-tabular flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>LOWER [SPACE]</span>
          </button>
        </div>
      </div>

      {/* Bottom Row: Music Box Wind Control (CAM 11) + Architectural Camera Map */}
      <div className="flex flex-col sm:flex-row items-end justify-between gap-4">
        {/* Left side: Music Box Interface on CAM 11 (or subtle reminder) */}
        <div className="pointer-events-auto">
          {isCam11 ? (
            <div className="bg-zinc-950/92 border border-zinc-600 p-4 w-72 shadow-2xl">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-mono-tabular text-xs font-semibold tracking-wider text-zinc-200">
                  PRIZE CORNER MUSIC BOX
                </span>
                <span
                  className={`font-mono-tabular text-xs font-bold ${
                    isCritical
                      ? 'text-red-400'
                      : isLow
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {musicPct}%
                </span>
              </div>

              {/* Circular & linear winding visual */}
              <div className="flex items-center gap-3 mb-3">
                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center border border-zinc-700 bg-zinc-900">
                  <Disc3
                    className={`w-8 h-8 transition-transform ${
                      snapshot.isWindingMusicBox
                        ? 'text-emerald-400 animate-spin'
                        : isCritical
                        ? 'text-red-400'
                        : 'text-zinc-400'
                    }`}
                  />
                </div>
                <div className="flex-1">
                  <div className="h-3 w-full bg-zinc-800 border border-zinc-700 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        isCritical
                          ? 'bg-red-500'
                          : isLow
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${musicPct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-400">
                    {snapshot.puppetStage === 3
                      ? 'Box depleted — Puppet is loose!'
                      : snapshot.isWindingMusicBox
                      ? 'Winding mechanism engaged...'
                      : 'Hold button or [E] to wind'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onMouseDown={onWindStart}
                onMouseUp={onWindEnd}
                onMouseLeave={onWindEnd}
                onTouchStart={(e) => {
                  e.preventDefault();
                  onWindStart();
                }}
                onTouchEnd={onWindEnd}
                disabled={snapshot.puppetStage === 3}
                className={`w-full py-2.5 px-4 font-mono-tabular text-xs font-bold tracking-wider border transition-colors cursor-pointer ${
                  snapshot.puppetStage === 3
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                    : snapshot.isWindingMusicBox
                    ? 'bg-emerald-700 border-emerald-400 text-white'
                    : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100'
                }`}
              >
                {snapshot.isWindingMusicBox
                  ? 'WINDING... [E]'
                  : 'HOLD TO WIND MUSIC BOX [E]'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSelectCamera(CameraId.CAM_11)}
              className="bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-700 px-3.5 py-2 text-xs font-mono-tabular text-zinc-300 cursor-pointer transition-colors"
            >
              JUMP TO CAM 11 (MUSIC BOX: {musicPct}%)
            </button>
          )}
        </div>

        {/* Right side: Overhead Restaurant Architectural Map */}
        <div className="pointer-events-auto bg-zinc-950/90 border border-zinc-600 p-3 w-72 sm:w-88">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-tabular text-[11px] font-semibold tracking-widest text-zinc-400">
              FLOOR PLAN · {activeCam.shortName.toUpperCase()}
            </span>
            <span className="font-mono-tabular text-[11px] text-zinc-400">
              12 FEEDS
            </span>
          </div>

          <div className="relative w-full aspect-[16/11] bg-black/75 border border-zinc-800">
            {/* Architectural Connecting Hallway Lines */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* Main Corridor spine */}
              <rect
                x="29"
                y="27"
                width="6"
                height="50"
                fill="none"
                stroke="#3f3f46"
                strokeWidth="0.9"
              />
              {/* Vent connections to Office */}
              <line x1="16" y1="82" x2="16" y2="90" stroke="#52525b" strokeWidth="1.2" />
              <line x1="16" y1="90" x2="24" y2="90" stroke="#52525b" strokeWidth="1.2" />
              <line x1="44" y1="82" x2="44" y2="90" stroke="#52525b" strokeWidth="1.2" />
              <line x1="44" y1="90" x2="38" y2="90" stroke="#52525b" strokeWidth="1.2" />
              {/* East wing connections */}
              <line x1="52" y1="36" x2="55" y2="36" stroke="#3f3f46" strokeWidth="1" />
              <line x1="65" y1="23" x2="65" y2="28" stroke="#3f3f46" strokeWidth="1" />
              <line x1="76" y1="38" x2="78" y2="38" stroke="#3f3f46" strokeWidth="1" />
              <line x1="66" y1="45" x2="66" y2="64" stroke="#3f3f46" strokeWidth="1" />
              <line x1="66" y1="64" x2="76" y2="64" stroke="#3f3f46" strokeWidth="1" />
              {/* Security Office box */}
              <rect
                x="24"
                y="84"
                width="14"
                height="12"
                fill="#18181b"
                stroke="#71717a"
                strokeWidth="1"
              />
              <text
                x="31"
                y="91.5"
                textAnchor="middle"
                fill="#a1a1aa"
                fontSize="4.2"
                fontFamily="monospace"
              >
                YOU
              </text>
            </svg>

            {/* 12 Selectable Camera Buttons */}
            {CAMERA_ORDER.map((id) => {
              const info = CAMERAS[id];
              const isSelected = snapshot.selectedCamera === id;
              const isPrizeAlert = id === CameraId.CAM_11 && musicPct <= 25;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectCamera(id)}
                  title={`${info.code}: ${info.name}`}
                  style={{
                    left: `${info.mapX}%`,
                    top: `${info.mapY}%`,
                    width: `${info.mapW}%`,
                    height: `${info.mapH}%`,
                  }}
                  className={`absolute flex items-center justify-center font-mono-tabular text-[9px] sm:text-[10px] font-bold border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-700/90 border-emerald-300 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)] z-10'
                      : isPrizeAlert
                      ? 'bg-red-950/90 border-red-400 text-red-200 hover:bg-red-900'
                      : 'bg-zinc-900/90 border-zinc-500 text-zinc-200 hover:bg-zinc-700'
                  }`}
                >
                  {info.code.replace(' ', '')}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
