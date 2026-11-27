import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DoorClosed,
  DoorOpen,
  Lightbulb,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Home,
  Video,
  X,
} from 'lucide-react';
import { soundEngine } from '../../game/audio';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../game/constants';
import { SaveData } from '../../game/types';
import { SettingsPanel } from '../../components/SettingsPanel';
import { createFnaf1Snapshot, stepFnaf1Simulation } from './fnaf1AiEngine';
import { renderFnaf1CameraFeed } from './fnaf1CameraRenderer';
import {
  FNAF1_CAMERAS,
  FNAF1_CAMERA_ORDER,
  FNAF1_DEATH_TIPS,
  FNAF1_ENEMY_NAMES,
  FNAF1_NIGHT_CONFIGS,
} from './fnaf1Constants';
import { FNAF1_MAX_PAN_PX, renderFnaf1Office } from './fnaf1OfficeRenderer';
import { Fnaf1CamId, Fnaf1EnemyId, Fnaf1Snapshot } from './fnaf1Types';

interface FNAF1GameProps {
  nightNumber: number;
  isCustomNight: boolean;
  saveData: SaveData;
  isPaused: boolean;
  isJumpscare: boolean;
  onTogglePause: () => void;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onTriggerJumpscare: (attackerName: string, tip: string) => void;
  onVictory: () => void;
  onRestartNight: () => void;
  onReturnToMenu: () => void;
}

export const FNAF1Game: React.FC<FNAF1GameProps> = ({
  nightNumber,
  isCustomNight,
  saveData,
  isPaused,
  isJumpscare,
  onTogglePause,
  onUpdateSave,
  onTriggerJumpscare,
  onVictory,
  onRestartNight,
  onReturnToMenu,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const camBufRef = useRef<HTMLCanvasElement | null>(null);
  const camBufCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const leftPanelRef = useRef<HTMLDivElement | null>(null);
  const rightPanelRef = useRef<HTMLDivElement | null>(null);
  const lastHudKeyRef = useRef<string>('');

  const snapshotRef = useRef<Fnaf1Snapshot>(
    createFnaf1Snapshot({
      nightNumber,
      isCustomNight,
      customLevels: saveData.fnaf1.customNightLevels,
      nightDurationSec: saveData.display.nightDurationSec,
    })
  );

  const targetPanRef = useRef(0);
  const panModeRef = useRef<'mouse' | 'keys'>('mouse');
  const arrowKeysRef = useRef({ left: false, right: false });
  const [hud, setHud] = useState<Fnaf1Snapshot>(() => ({ ...snapshotRef.current }));

  const saveRef = useRef(saveData);
  saveRef.current = saveData;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const jumpscareRef = useRef(isJumpscare);
  jumpscareRef.current = isJumpscare;

  const syncHud = useCallback(() => {
    setHud({ ...snapshotRef.current });
  }, []);

  const toggleLeftDoor = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || s.powerOutage || s.monitorOpen) return;
    s.leftDoorClosed = !s.leftDoorClosed;
    soundEngine.playDoorSlam(s.leftDoorClosed);
    syncHud();
  }, [syncHud]);

  const toggleRightDoor = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || s.powerOutage || s.monitorOpen) return;
    s.rightDoorClosed = !s.rightDoorClosed;
    soundEngine.playDoorSlam(s.rightDoorClosed);
    syncHud();
  }, [syncHud]);

  const toggleLeftLight = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || s.powerOutage || s.monitorOpen) return;
    s.leftLightOn = !s.leftLightOn;
    if (s.leftLightOn) s.rightLightOn = false;
    soundEngine.playClick(s.leftLightOn ? 820 : 540);
    soundEngine.playDoorLightHum(s.leftLightOn || s.rightLightOn);
    syncHud();
  }, [syncHud]);

  const toggleRightLight = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || s.powerOutage || s.monitorOpen) return;
    s.rightLightOn = !s.rightLightOn;
    if (s.rightLightOn) s.leftLightOn = false;
    soundEngine.playClick(s.rightLightOn ? 820 : 540);
    soundEngine.playDoorLightHum(s.leftLightOn || s.rightLightOn);
    syncHud();
  }, [syncHud]);

  const toggleMonitor = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || s.powerOutage) return;
    s.monitorOpen = !s.monitorOpen;
    if (s.monitorOpen) {
      s.leftLightOn = false;
      s.rightLightOn = false;
      soundEngine.playDoorLightHum(false);
    }
    s.cameraStaticBurst = 0.9;
    soundEngine.playMonitorToggle(s.monitorOpen);
    if (s.monitorOpen) soundEngine.playCameraStaticBurst();
    syncHud();
  }, [syncHud]);

  const selectCamera = useCallback(
    (camId: Fnaf1CamId) => {
      const s = snapshotRef.current;
      if (pausedRef.current || jumpscareRef.current || !s.monitorOpen || s.powerOutage) return;
      if (s.selectedCamera !== camId) {
        s.selectedCamera = camId;
        s.cameraStaticBurst = 0.85;
        soundEngine.playCameraStaticBurst();
        soundEngine.playClick(740);
        syncHud();
      }
    },
    [syncHud]
  );

  // Auto-focus container and use capture-phase document keyboard listeners
  useEffect(() => {
    window.focus();
    containerRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        if (!jumpscareRef.current) {
          e.preventDefault();
          onTogglePause();
        }
        return;
      }
      if (pausedRef.current || jumpscareRef.current) return;

      if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft') {
        e.preventDefault();
        arrowKeysRef.current.left = true;
        panModeRef.current = 'keys';
        return;
      }
      if (e.key === 'ArrowRight' || e.code === 'ArrowRight') {
        e.preventDefault();
        arrowKeysRef.current.right = true;
        panModeRef.current = 'keys';
        return;
      }

      if (e.repeat) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        toggleMonitor();
      } else if (e.key.toLowerCase() === 'q' || e.code === 'KeyQ') {
        toggleLeftDoor();
      } else if (e.key.toLowerCase() === 'a' || e.code === 'KeyA') {
        toggleLeftLight();
      } else if (e.key.toLowerCase() === 'e' || e.code === 'KeyE') {
        toggleRightDoor();
      } else if (e.key.toLowerCase() === 'd' || e.code === 'KeyD') {
        toggleRightLight();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft') arrowKeysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.code === 'ArrowRight') arrowKeysRef.current.right = false;
    };
    const onBlur = () => {
      arrowKeysRef.current.left = false;
      arrowKeysRef.current.right = false;
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [onTogglePause, toggleLeftDoor, toggleLeftLight, toggleMonitor, toggleRightDoor, toggleRightLight]);

  // 60fps Game & Canvas Render Loop
  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();
    let ended = false;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const snap = snapshotRef.current;
      const currentSave = saveRef.current;

      if (!pausedRef.current && !ended) {
        if (jumpscareRef.current) {
          snap.jumpscareTimer += dt;
        } else {
          if (panModeRef.current === 'keys') {
            const dir = (arrowKeysRef.current.right ? 1 : 0) - (arrowKeysRef.current.left ? 1 : 0);
            const invert = currentSave.controls.invertPan ? -1 : 1;
            targetPanRef.current = Math.max(
              -1,
              Math.min(1, targetPanRef.current + dir * invert * dt * 2.5)
            );
          }
          const rawPan = Math.max(
            -1,
            Math.min(1, targetPanRef.current * Math.max(0.65, currentSave.display.mouseSensitivity))
          );
          const res = stepFnaf1Simulation(snap, {
            dt,
            targetPan: rawPan,
            rareEventsEnabled: currentSave.display.rareEventsEnabled,
          });

          if (res.victory) {
            ended = true;
            soundEngine.playDoorLightHum(false);
            soundEngine.playSixAmChime();
            onVictory();
          } else if (res.jumpscareBy) {
            ended = true;
            snap.monitorOpen = false;
            soundEngine.playDoorLightHum(false);
            soundEngine.playJumpscare();
            onTriggerJumpscare(
              FNAF1_ENEMY_NAMES[res.jumpscareBy],
              FNAF1_DEATH_TIPS[res.jumpscareBy]
            );
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        if (!ctxRef.current) {
          ctxRef.current = canvas.getContext('2d', { alpha: false });
        }
        const ctx = ctxRef.current;
        if (ctx) {
          const tSec = now / 1000;
          const m = snap.monitorTransition;
          if (m >= 0.96 && !snap.jumpscareAttacker) {
            renderFnaf1CameraFeed(ctx, snap, currentSave.display, tSec);
          } else if (m > 0.02 && !snap.jumpscareAttacker) {
            renderFnaf1Office(ctx, snap, currentSave.display, tSec);
            if (!camBufRef.current) {
              const off = document.createElement('canvas');
              off.width = VIRTUAL_WIDTH;
              off.height = VIRTUAL_HEIGHT;
              camBufRef.current = off;
              camBufCtxRef.current = off.getContext('2d', { alpha: false });
            }
            const buf = camBufRef.current;
            const bctx = camBufCtxRef.current;
            if (bctx) {
              renderFnaf1CameraFeed(bctx, snap, currentSave.display, tSec);
              const ease = m * m * (3 - 2 * m);
              const dw = VIRTUAL_WIDTH * (0.82 + 0.18 * ease);
              const dh = VIRTUAL_HEIGHT * (0.34 + 0.66 * ease);
              ctx.drawImage(buf, (VIRTUAL_WIDTH - dw) / 2, (1 - ease) * VIRTUAL_HEIGHT * 0.9, dw, dh);
            }
          } else {
            renderFnaf1Office(ctx, snap, currentSave.display, tSec);
          }
        }
      }

      // Directly reposition world-anchored Left & Right Door/Light panels via DOM refs
      const livePanPx = snap.panOffset * FNAF1_MAX_PAN_PX;
      if (leftPanelRef.current) {
        leftPanelRef.current.style.left = `${((-212 - livePanPx) / VIRTUAL_WIDTH) * 100}%`;
      }
      if (rightPanelRef.current) {
        rightPanelRef.current.style.left = `${((1652 - livePanPx) / VIRTUAL_WIDTH) * 100}%`;
      }

      const pwrInt = Math.ceil(snap.power);
      const monReady = snap.monitorTransition >= 0.85 ? 1 : 0;
      const hudKey = `${snap.currentHour}|${pwrInt}|${snap.usageLevel}|${
        snap.leftDoorClosed ? 1 : 0
      }|${snap.rightDoorClosed ? 1 : 0}|${snap.leftLightOn ? 1 : 0}|${
        snap.rightLightOn ? 1 : 0
      }|${snap.monitorOpen ? 1 : 0}|${monReady}|${snap.selectedCamera}|${
        snap.powerOutage ? 1 : 0
      }`;

      if (hudKey !== lastHudKeyRef.current) {
        lastHudKeyRef.current = hudKey;
        setHud({ ...snap });
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      soundEngine.playDoorLightHum(false);
    };
  }, [onTriggerJumpscare, onVictory]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pausedRef.current || snapshotRef.current.monitorOpen || isJumpscare) return;
    panModeRef.current = 'mouse';
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const invert = saveData.controls.invertPan ? -1 : 1;
    targetPanRef.current = Math.max(-1, Math.min(1, normX * invert));
  };

  const hourDisplay = hud.currentHour === 0 ? '12 AM' : `${hud.currentHour} AM`;
  const nightLabel = isCustomNight
    ? 'Custom Night'
    : FNAF1_NIGHT_CONFIGS[nightNumber]?.title ?? `Night ${nightNumber}`;
  const powerPct = Math.max(0, Math.ceil(hud.power));
  const panPx = snapshotRef.current.panOffset * FNAF1_MAX_PAN_PX;
  const activeCam = FNAF1_CAMERAS[hud.selectedCamera];

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="relative w-screen h-screen bg-black flex items-center justify-center overflow-hidden outline-none"
      onMouseMove={handleMouseMove}
      onMouseDown={() => containerRef.current?.focus({ preventScroll: true })}
    >
      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] bg-black overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={VIRTUAL_WIDTH}
          height={VIRTUAL_HEIGHT}
          className="w-full h-full block"
        />

        {/* World-Anchored Left & Right Office Door/Light Panels */}
        {!hud.monitorOpen && !hud.powerOutage && !isJumpscare && (
          <>
            <div
              ref={leftPanelRef}
              style={{ left: `${((-212 - panPx) / VIRTUAL_WIDTH) * 100}%`, top: '48%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col gap-2 bg-zinc-900/95 border-2 border-zinc-600 p-2 shadow-xl z-10"
            >
              <button
                type="button"
                onClick={toggleLeftDoor}
                className={`px-2.5 py-2.5 border-2 font-mono-tabular text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  hud.leftDoorClosed
                    ? 'bg-emerald-600 border-emerald-200 text-white'
                    : 'bg-red-700 hover:bg-red-600 border-red-300 text-white'
                }`}
              >
                {hud.leftDoorClosed ? <DoorClosed className="w-4 h-4" /> : <DoorOpen className="w-4 h-4" />}
                <span>DOOR</span>
                <span className="text-[9px] opacity-80">[Q]</span>
              </button>
              <button
                type="button"
                onClick={toggleLeftLight}
                className={`px-2.5 py-2.5 border-2 font-mono-tabular text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  hud.leftLightOn
                    ? 'bg-amber-200 border-white text-zinc-950'
                    : 'bg-zinc-300 hover:bg-white border-zinc-400 text-zinc-900'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>LIGHT</span>
                <span className="text-[9px] opacity-80">[A]</span>
              </button>
            </div>

            <div
              ref={rightPanelRef}
              style={{ left: `${((1652 - panPx) / VIRTUAL_WIDTH) * 100}%`, top: '48%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col gap-2 bg-zinc-900/95 border-2 border-zinc-600 p-2 shadow-xl z-10"
            >
              <button
                type="button"
                onClick={toggleRightDoor}
                className={`px-2.5 py-2.5 border-2 font-mono-tabular text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  hud.rightDoorClosed
                    ? 'bg-emerald-600 border-emerald-200 text-white'
                    : 'bg-red-700 hover:bg-red-600 border-red-300 text-white'
                }`}
              >
                {hud.rightDoorClosed ? <DoorClosed className="w-4 h-4" /> : <DoorOpen className="w-4 h-4" />}
                <span>DOOR</span>
                <span className="text-[9px] opacity-80">[E]</span>
              </button>
              <button
                type="button"
                onClick={toggleRightLight}
                className={`px-2.5 py-2.5 border-2 font-mono-tabular text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  hud.rightLightOn
                    ? 'bg-amber-200 border-white text-zinc-950'
                    : 'bg-zinc-300 hover:bg-white border-zinc-400 text-zinc-900'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>LIGHT</span>
                <span className="text-[9px] opacity-80">[D]</span>
              </button>
            </div>
          </>
        )}

        {/* FNAF 1 Camera Map Overlay */}
        {(hud.monitorOpen || hud.monitorTransition >= 0.85) && !hud.powerOutage && !isJumpscare && (
          <div
            className={`absolute inset-0 pointer-events-none flex flex-col justify-between p-5 sm:p-7 transition-opacity duration-150 ${
              hud.monitorTransition >= 0.85 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="pointer-events-auto bg-black/75 border border-zinc-700/70 px-3.5 py-2 flex items-center gap-3">
                <Video className="w-4 h-4 text-red-500" />
                <div className="font-mono-tabular text-xs sm:text-sm text-zinc-200">
                  <span>{activeCam.code}</span>
                  <span className="mx-2 text-zinc-500">/</span>
                  <span className="font-semibold text-white">{activeCam.name}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleMonitor}
                className="pointer-events-auto px-3 py-1.5 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-600 text-zinc-200 text-xs font-mono-tabular flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>LOWER [SPACE]</span>
              </button>
            </div>

            <div className="flex justify-end items-end">
              <div className="pointer-events-auto bg-zinc-950/92 border border-zinc-600 p-3 w-72 sm:w-88">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-tabular text-[11px] font-semibold tracking-widest text-zinc-400">
                    FAZBEAR&apos;S PIZZA · {activeCam.shortName.toUpperCase()}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-zinc-400">11 FEEDS</span>
                </div>
                <div className="relative w-full aspect-[16/11] bg-black/80 border border-zinc-800">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
                    <rect x="40" y="80" width="20" height="14" fill="#18181b" stroke="#71717a" strokeWidth="1" />
                    <text x="50" y="89" textAnchor="middle" fill="#a1a1aa" fontSize="4.2" fontFamily="monospace">
                      YOU
                    </text>
                  </svg>
                  {FNAF1_CAMERA_ORDER.map((id) => {
                    const info = FNAF1_CAMERAS[id];
                    const selected = hud.selectedCamera === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => selectCamera(id)}
                        style={{
                          left: `${info.mapX}%`,
                          top: `${info.mapY}%`,
                          width: `${info.mapW}%`,
                          height: `${info.mapH}%`,
                        }}
                        className={`absolute flex items-center justify-center font-mono-tabular text-[9px] font-bold border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-emerald-700/90 border-emerald-300 text-white z-10'
                            : 'bg-zinc-900/90 border-zinc-500 text-zinc-200 hover:bg-zinc-700'
                        }`}
                      >
                        {info.code.replace('CAM ', '')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Left Pause & Bottom Left Power / Usage HUD + Top Right Clock */}
        {!isJumpscare && (
          <>
            <div className="absolute top-3 left-4 sm:top-5 sm:left-6 z-20">
              <button
                type="button"
                onClick={onTogglePause}
                className="px-2 py-1 bg-black/65 hover:bg-zinc-900 border border-zinc-700 text-zinc-300 font-mono-tabular text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <Pause className="w-3 h-3" />
                <span>[ESC]</span>
              </button>
            </div>

            <div className="absolute top-3 right-4 sm:top-5 sm:right-6 text-right pointer-events-none z-20 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              <div className="font-mono-tabular text-base sm:text-xl font-bold text-white leading-tight">
                {nightLabel}
              </div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white leading-tight mt-0.5">
                {hourDisplay}
              </div>
            </div>

            {/* Bottom Left: Classic FNAF 1 Power Left & Usage Bars */}
            {!hud.powerOutage && (
              <div className="absolute bottom-3 left-4 sm:bottom-5 sm:left-6 pointer-events-none z-20 space-y-1.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                <div className="font-mono-tabular text-sm sm:text-base font-bold text-white">
                  Power left: {powerPct}%
                </div>
                <div className="flex items-center gap-2 font-mono-tabular text-xs sm:text-sm font-bold text-white">
                  <span>Usage:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((bar) => (
                      <div
                        key={bar}
                        className={`w-3.5 h-5 border border-zinc-700 ${
                          bar <= hud.usageLevel
                            ? bar <= 2
                              ? 'bg-emerald-500'
                              : bar === 3
                              ? 'bg-amber-400'
                              : 'bg-red-600'
                            : 'bg-zinc-950/60'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Center Monitor Bar */}
            {!hud.monitorOpen && !hud.powerOutage && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20">
                <button
                  type="button"
                  onClick={toggleMonitor}
                  className="px-8 py-3 bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-400/80 text-slate-100 font-mono-tabular text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer shadow-xl"
                >
                  <Monitor className="w-4 h-4" />
                  <span>CAMERAS [SPACE]</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Pause Modal */}
      {isPaused && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-zinc-700 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h2 className="font-display text-4xl font-bold tracking-wider text-white">
                  FNAF 1 · SHIFT PAUSED
                </h2>
                <p className="font-mono-tabular text-xs text-zinc-400 mt-1">
                  {nightLabel} · {hourDisplay} · Power {powerPct}%
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-mono-tabular text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>RESUME</span>
                </button>
                <button
                  type="button"
                  onClick={onRestartNight}
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-600 text-zinc-200 font-mono-tabular text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESTART</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="px-4 py-2 bg-zinc-900 hover:bg-red-950 border border-zinc-600 hover:border-red-600 text-zinc-200 font-mono-tabular text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>MAIN MENU</span>
                </button>
              </div>
            </div>
            <SettingsPanel
              saveData={saveData}
              onUpdateSave={onUpdateSave}
              showResetProgress={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};
