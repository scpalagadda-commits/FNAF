import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Home,
  Lock,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Unlock,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { SettingsPanel } from '../../components/SettingsPanel';
import { soundEngine } from '../../game/audio';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../game/constants';
import { SaveData } from '../../game/types';
import {
  createFnaf3Snapshot,
  startSystemReboot,
  stepFnaf3Simulation,
  toggleSealVent,
  triggerAudioLure,
} from './fnaf3AiEngine';
import { renderFnaf3CameraFeed } from './fnaf3CameraRenderer';
import {
  FNAF3_CAMERAS,
  FNAF3_CAMERA_ORDER,
  FNAF3_DEATH_TIPS,
  FNAF3_NIGHT_CONFIGS,
  FNAF3_VENTS,
  FNAF3_VENT_ORDER,
} from './fnaf3Constants';
import { renderFnaf3Office } from './fnaf3OfficeRenderer';
import { Fnaf3CamId, Fnaf3Snapshot, Fnaf3VentId } from './fnaf3Types';

interface FNAF3GameProps {
  nightNumber: number;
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

export const FNAF3Game: React.FC<FNAF3GameProps> = ({
  nightNumber,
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
  const lastHudKeyRef = useRef<string>('');

  const snapshotRef = useRef<Fnaf3Snapshot>(
    createFnaf3Snapshot({
      nightNumber,
      nightDurationSec: saveData.display.nightDurationSec,
    })
  );

  const targetPanRef = useRef(0);
  const panModeRef = useRef<'mouse' | 'keys'>('mouse');
  const arrowKeysRef = useRef({ left: false, right: false });
  const [hud, setHud] = useState<Fnaf3Snapshot>(() => ({ ...snapshotRef.current }));

  const saveRef = useRef(saveData);
  saveRef.current = saveData;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const jumpscareRef = useRef(isJumpscare);
  jumpscareRef.current = isJumpscare;

  const syncHud = useCallback(() => {
    setHud({ ...snapshotRef.current });
  }, []);

  const toggleMonitor = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current) return;
    s.monitorOpen = !s.monitorOpen;
    if (s.monitorOpen) {
      s.maintenanceOpen = false;
      // Chance for Phantom Foxy to ready up when opening monitor on later nights
      if (
        s.nightNumber >= 3 &&
        !s.foxyReadyInOffice &&
        Math.random() < 0.14 * s.nightNumber * 0.25
      ) {
        s.foxyReadyInOffice = true;
      }
    }
    s.cameraStaticBurst = 0.85;
    soundEngine.playMonitorToggle(s.monitorOpen);
    if (s.monitorOpen) soundEngine.playCameraStaticBurst();
    syncHud();
  }, [syncHud]);

  const toggleMaintenance = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current) return;
    s.maintenanceOpen = !s.maintenanceOpen;
    if (s.maintenanceOpen) s.monitorOpen = false;
    soundEngine.playClick(s.maintenanceOpen ? 720 : 480);
    syncHud();
  }, [syncHud]);

  const selectCam = useCallback(
    (camId: Fnaf3CamId) => {
      const s = snapshotRef.current;
      if (pausedRef.current || jumpscareRef.current || !s.monitorOpen) return;
      s.mapMode = 'CAM';
      if (s.selectedCam !== camId) {
        s.selectedCam = camId;
        s.cameraStaticBurst = 0.85;
        s.cameraUsesSinceError += 1;
        if (s.nightNumber >= 3 && s.cameraUsesSinceError >= 18 && s.systems.camera === 'ONLINE') {
          s.systems.camera = 'ERROR';
          s.cameraUsesSinceError = 0;
          soundEngine.playSystemErrorBeep();
        }
        soundEngine.playCameraStaticBurst();
        soundEngine.playClick(730);
        syncHud();
      }
    },
    [syncHud]
  );

  const selectVent = useCallback(
    (ventId: Fnaf3VentId) => {
      const s = snapshotRef.current;
      if (pausedRef.current || jumpscareRef.current || !s.monitorOpen) return;
      s.mapMode = 'VENT';
      if (s.selectedVent !== ventId) {
        s.selectedVent = ventId;
        s.cameraStaticBurst = 0.75;
        soundEngine.playCameraStaticBurst();
        soundEngine.playClick(690);
        syncHud();
      }
    },
    [syncHud]
  );

  const handlePlayAudio = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || !s.monitorOpen || s.mapMode !== 'CAM') {
      return;
    }
    triggerAudioLure(s, s.selectedCam);
    syncHud();
  }, [syncHud]);

  const handleToggleSealVent = useCallback(() => {
    const s = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current || !s.monitorOpen || s.mapMode !== 'VENT') {
      return;
    }
    toggleSealVent(s, s.selectedVent);
    syncHud();
  }, [syncHud]);

  const handleReboot = useCallback(
    (target: 'audio' | 'camera' | 'ventilation' | 'all') => {
      const s = snapshotRef.current;
      if (pausedRef.current || jumpscareRef.current || !s.maintenanceOpen) return;
      startSystemReboot(s, target);
      syncHud();
    },
    [syncHud]
  );

  // Auto-focus container on mount and use document capture-phase keyboard listeners so keys work reliably even after button clicks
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
      } else if (e.key.toLowerCase() === 'a' || e.code === 'KeyA') {
        e.preventDefault();
        toggleMaintenance();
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
  }, [onTogglePause, toggleMaintenance, toggleMonitor]);

  // 60fps Loop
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
          const res = stepFnaf3Simulation(snap, {
            dt,
            targetPan: rawPan,
          });

          if (res.victory) {
            ended = true;
            soundEngine.playSixAmChime();
            onVictory();
          } else if (res.jumpscareBy) {
            ended = true;
            snap.monitorOpen = false;
            snap.maintenanceOpen = false;
            soundEngine.playJumpscare();
            onTriggerJumpscare('Springtrap', FNAF3_DEATH_TIPS.SPRINGTRAP);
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
            renderFnaf3CameraFeed(ctx, snap, currentSave.display, tSec);
          } else if (m > 0.02 && !snap.jumpscareAttacker) {
            renderFnaf3Office(ctx, snap, currentSave.display, tSec);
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
              renderFnaf3CameraFeed(bctx, snap, currentSave.display, tSec);
              ctx.save();
              ctx.globalAlpha = m;
              ctx.drawImage(buf, 0, 0);
              ctx.restore();
            }
          } else {
            renderFnaf3Office(ctx, snap, currentSave.display, tSec);
          }
        }
      }

      // Update React HUD only when discrete values or reboot bar changes meaningfully
      const rebootPct = snap.rebootTarget ? Math.floor(snap.rebootProgress * 20) : -1;
      const key = `${snap.currentHour}|${snap.monitorOpen}|${snap.maintenanceOpen}|${snap.selectedCam}|${snap.selectedVent}|${snap.mapMode}|${snap.sealedVent}|${snap.systems.audio}|${snap.systems.camera}|${snap.systems.ventilation}|${snap.rebootTarget}|${rebootPct}|${Math.ceil(snap.audioCooldown)}|${snap.warningText ?? ''}`;
      if (key !== lastHudKeyRef.current) {
        lastHudKeyRef.current = key;
        setHud({ ...snap });
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [onTriggerJumpscare, onVictory]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const snap = snapshotRef.current;
    if (snap.monitorOpen || snap.maintenanceOpen || isPaused || isJumpscare) return;
    panModeRef.current = 'mouse';
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const dead = Math.abs(nx) < 0.14 ? 0 : (nx - Math.sign(nx) * 0.14) / 0.86;
    targetPanRef.current = saveData.controls.invertPan ? -dead : dead;
  };

  const hourDisplay = hud.currentHour === 0 ? '12 AM' : `${hud.currentHour} AM`;
  const nightTitle = FNAF3_NIGHT_CONFIGS[hud.nightNumber]?.title ?? `Night ${hud.nightNumber}`;
  const anyError =
    hud.systems.audio === 'ERROR' ||
    hud.systems.camera === 'ERROR' ||
    hud.systems.ventilation === 'ERROR';

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="relative w-screen h-screen bg-black flex items-center justify-center overflow-hidden select-none outline-none"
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

        {!saveData.display.performanceMode && (
          <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-28" />
        )}

      {/* Top HUD */}
      {!isJumpscare && (
        <div className="pointer-events-none absolute top-4 left-5 right-5 flex items-start justify-between z-20">
          <div className="bg-black/75 border border-lime-900/60 px-3.5 py-2 flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onTogglePause}
              className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
              title="Pause (ESC)"
            >
              <Pause className="w-4 h-4" />
            </button>
            <div>
              <div className="font-mono-tabular text-[11px] text-lime-400/80 tracking-widest">
                FAZBEAR&apos;S FRIGHT · {nightTitle.toUpperCase()}
              </div>
              <div className="flex items-center gap-2 text-xs font-mono-tabular">
                <span className={hud.systems.audio === 'ONLINE' ? 'text-emerald-400' : 'text-red-400'}>
                  AUD:{hud.systems.audio === 'ONLINE' ? 'OK' : hud.systems.audio}
                </span>
                <span className="text-zinc-600">·</span>
                <span className={hud.systems.camera === 'ONLINE' ? 'text-emerald-400' : 'text-red-400'}>
                  CAM:{hud.systems.camera === 'ONLINE' ? 'OK' : hud.systems.camera}
                </span>
                <span className="text-zinc-600">·</span>
                <span className={hud.systems.ventilation === 'ONLINE' ? 'text-emerald-400' : 'text-red-400'}>
                  VENT:{hud.systems.ventilation === 'ONLINE' ? 'OK' : hud.systems.ventilation}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-black/75 border border-lime-900/60 px-4 py-2 text-right">
            <div className="font-display text-3xl sm:text-4xl font-bold text-lime-100 leading-none">
              {hourDisplay}
            </div>
            <div className="font-mono-tabular text-[11px] text-lime-500/80 mt-1">
              {nightTitle}
            </div>
          </div>
        </div>
      )}

      {/* System Warning Banner */}
      {!isJumpscare && hud.warningText && !hud.maintenanceOpen && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 bg-red-950/90 border border-red-500 px-4 py-1.5 flex items-center gap-2 text-red-200 font-mono-tabular text-xs animate-pulse">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <span>{hud.warningText}</span>
        </div>
      )}

      {/* Left Maintenance Terminal Modal */}
      {!isJumpscare && hud.maintenanceOpen && (
        <div className="absolute left-6 top-24 bottom-24 w-[350px] max-w-[90vw] bg-[#0a0f08]/95 border-2 border-lime-700/80 p-5 z-30 flex flex-col justify-between shadow-2xl">
          <div>
            <div className="flex items-center justify-between border-b border-lime-900/70 pb-3 mb-4">
              <div className="flex items-center gap-2 text-lime-300 font-mono-tabular text-sm font-bold">
                <Wrench className="w-4 h-4" />
                <span>SYSTEM MAINTENANCE</span>
              </div>
              <button
                type="button"
                onClick={toggleMaintenance}
                className="text-xs font-mono-tabular px-2 py-0.5 bg-zinc-900 border border-zinc-700 text-zinc-300 cursor-pointer"
              >
                [A] CLOSE
              </button>
            </div>

            <div className="space-y-3 font-mono-tabular text-xs">
              {(
                [
                  { key: 'audio', label: 'Audio Devices', status: hud.systems.audio },
                  { key: 'camera', label: 'Camera System', status: hud.systems.camera },
                  { key: 'ventilation', label: 'Ventilation', status: hud.systems.ventilation },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between bg-black/70 border border-lime-950 px-3 py-2.5"
                >
                  <div>
                    <div className="text-zinc-200 font-semibold">{item.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        item.status === 'ONLINE'
                          ? 'text-emerald-400'
                          : item.status === 'REBOOTING'
                          ? 'text-amber-300'
                          : 'text-red-400 animate-pulse'
                      }`}
                    >
                      STATUS: {item.status}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={item.status !== 'ERROR' || Boolean(hud.rebootTarget)}
                    onClick={() => handleReboot(item.key)}
                    className={`px-2.5 py-1.5 border text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      item.status === 'ERROR'
                        ? 'bg-red-900/70 hover:bg-red-800 border-red-500 text-red-100'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    REBOOT
                  </button>
                </div>
              ))}
            </div>

            {/* Reboot All Button */}
            <button
              type="button"
              disabled={!anyError || Boolean(hud.rebootTarget)}
              onClick={() => handleReboot('all')}
              className="mt-4 w-full py-2.5 bg-lime-900/50 hover:bg-lime-800/70 disabled:opacity-40 disabled:cursor-not-allowed border border-lime-600 text-lime-200 font-mono-tabular text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${hud.rebootTarget ? 'animate-spin' : ''}`} />
              <span>REBOOT ALL SYSTEMS</span>
            </button>

            {hud.rebootTarget && (
              <div className="mt-4 bg-black/80 border border-amber-700/70 p-3">
                <div className="flex justify-between font-mono-tabular text-[11px] text-amber-300 mb-1.5">
                  <span>REBOOTING {hud.rebootTarget.toUpperCase()}...</span>
                  <span>{Math.round(hud.rebootProgress * 100)}%</span>
                </div>
                <div className="w-full h-2.5 bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.round(hud.rebootProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <p className="font-mono-tabular text-[11px] text-zinc-400 leading-relaxed">
            Keep Ventilation online to prevent blackouts and hallucinations. Audio and Camera errors stall Springtrap tracking.
          </p>
        </div>
      )}

      {/* Right Monitor Map Overlay */}
      {!isJumpscare && hud.monitorOpen && (
        <div className="absolute bottom-20 right-6 w-[380px] max-w-[92vw] bg-black/90 border border-lime-700/80 p-3.5 z-30 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-tabular text-xs font-bold text-lime-300">
              FAZBEAR&apos;S FRIGHT MAP
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  snapshotRef.current.mapMode = 'CAM';
                  syncHud();
                }}
                className={`px-2 py-1 text-[11px] font-mono-tabular border cursor-pointer ${
                  hud.mapMode === 'CAM'
                    ? 'bg-lime-500 text-black border-lime-300 font-bold'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                }`}
              >
                CAM MAP
              </button>
              <button
                type="button"
                onClick={() => {
                  snapshotRef.current.mapMode = 'VENT';
                  syncHud();
                }}
                className={`px-2 py-1 text-[11px] font-mono-tabular border cursor-pointer ${
                  hud.mapMode === 'VENT'
                    ? 'bg-amber-400 text-black border-amber-200 font-bold'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                }`}
              >
                VENT MAP
              </button>
            </div>
          </div>

          <div className="relative w-full h-[215px] bg-[#0a1008] border border-lime-900/70 mb-3 overflow-hidden">
            {/* Corridor connector backdrop */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-35">
              <rect x="28" y="84" width="22" height="12" fill="none" stroke="#84cc16" strokeWidth="1" />
              <line x1="30" y1="20" x2="80" y2="20" stroke="#65a30d" strokeWidth="1" />
              <line x1="36" y1="20" x2="36" y2="82" stroke="#65a30d" strokeWidth="1" />
              <line x1="58" y1="20" x2="58" y2="75" stroke="#65a30d" strokeWidth="1" />
            </svg>

            <div className="absolute bottom-1 left-[29%] w-[20%] text-center font-mono-tabular text-[9px] text-zinc-400 border border-zinc-700 bg-zinc-900/80 py-0.5">
              YOU
            </div>

            {hud.mapMode === 'CAM'
              ? FNAF3_CAMERA_ORDER.map((camId) => {
                  const info = FNAF3_CAMERAS[camId];
                  const active = hud.selectedCam === camId;
                  const pulse = hud.audioPulseCam === camId;
                  return (
                    <button
                      key={camId}
                      type="button"
                      onClick={() => selectCam(camId)}
                      style={{
                        left: `${info.mapX}%`,
                        top: `${info.mapY}%`,
                        width: `${info.mapW}%`,
                        height: `${info.mapH}%`,
                      }}
                      className={`absolute font-mono-tabular text-[9px] leading-tight border cursor-pointer transition-colors ${
                        active
                          ? 'bg-lime-500 text-black border-white font-bold z-10'
                          : pulse
                          ? 'bg-emerald-900 text-lime-200 border-lime-400 animate-pulse'
                          : 'bg-zinc-900/90 text-lime-200/85 border-lime-800 hover:border-lime-400'
                      }`}
                    >
                      {info.code.replace('CAM ', 'C')}
                    </button>
                  );
                })
              : FNAF3_VENT_ORDER.map((ventId) => {
                  const info = FNAF3_VENTS[ventId];
                  const active = hud.selectedVent === ventId;
                  const sealed = hud.sealedVent === ventId;
                  return (
                    <button
                      key={ventId}
                      type="button"
                      onClick={() => selectVent(ventId)}
                      onDoubleClick={() => {
                        selectVent(ventId);
                        toggleSealVent(snapshotRef.current, ventId);
                        syncHud();
                      }}
                      title="Click to view · Double-click to seal/unseal vent"
                      style={{
                        left: `${info.mapX}%`,
                        top: `${info.mapY}%`,
                        width: `${info.mapW}%`,
                        height: `${info.mapH}%`,
                      }}
                      className={`absolute font-mono-tabular text-[9px] leading-tight border cursor-pointer transition-colors ${
                        sealed
                          ? 'bg-red-800 text-white border-red-300 font-bold z-10'
                          : active
                          ? 'bg-amber-400 text-black border-white font-bold z-10'
                          : 'bg-zinc-900/90 text-amber-200 border-amber-800 hover:border-amber-400'
                      }`}
                    >
                      {info.code.replace('CAM ', 'C')}
                      {sealed ? '×' : ''}
                    </button>
                  );
                })}
          </div>

          {/* Action Bar: Play Audio OR Seal Vent */}
          {hud.mapMode === 'CAM' ? (
            <button
              type="button"
              disabled={hud.systems.audio !== 'ONLINE' || hud.audioCooldown > 0}
              onClick={handlePlayAudio}
              className={`w-full py-2.5 border font-mono-tabular text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                hud.systems.audio === 'ONLINE'
                  ? 'bg-lime-900/60 hover:bg-lime-800/80 border-lime-500 text-lime-100'
                  : 'bg-red-950/70 border-red-700 text-red-300'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>
                {hud.systems.audio !== 'ONLINE'
                  ? 'AUDIO OFFLINE (ERROR)'
                  : hud.audioCooldown > 0
                  ? `PLAY AUDIO (${Math.ceil(hud.audioCooldown)}s)`
                  : `PLAY AUDIO IN ${FNAF3_CAMERAS[hud.selectedCam].code}`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleToggleSealVent}
              className={`w-full py-2.5 border font-mono-tabular text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                hud.sealedVent === hud.selectedVent
                  ? 'bg-red-800 hover:bg-red-700 border-red-400 text-white'
                  : 'bg-amber-900/60 hover:bg-amber-800/80 border-amber-500 text-amber-100'
              }`}
            >
              {hud.sealedVent === hud.selectedVent ? (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>UNSEAL {FNAF3_VENTS[hud.selectedVent].code}</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>SEAL {FNAF3_VENTS[hud.selectedVent].code}</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Bottom Action Bar: Maintenance [A] & Monitor [SPACE] */}
      {!isJumpscare && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-4">
          <button
            type="button"
            onClick={toggleMaintenance}
            className={`px-5 py-2.5 border-2 font-mono-tabular text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors ${
              hud.maintenanceOpen
                ? 'bg-lime-500 text-black border-lime-200'
                : anyError
                ? 'bg-red-950/90 border-red-500 text-red-200 animate-pulse'
                : 'bg-zinc-950/90 hover:bg-zinc-900 border-lime-800 text-lime-200'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>[A] MAINTENANCE</span>
          </button>

          <button
            type="button"
            onClick={toggleMonitor}
            className={`px-8 py-2.5 border-2 font-mono-tabular text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors ${
              hud.monitorOpen
                ? 'bg-lime-500 text-black border-lime-200'
                : 'bg-zinc-950/90 hover:bg-zinc-900 border-lime-800 text-lime-200'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>[SPACE] {hud.monitorOpen ? 'LOWER MONITOR' : 'CAMERA / VENT MONITOR'}</span>
          </button>
        </div>
      )}
      </div>

      {/* Pause Overlay */}
      {isPaused && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-40 flex items-center justify-center p-6">
          <div className="bg-zinc-950 border border-zinc-800 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-5">
              <div>
                <h2 className="font-display text-3xl font-bold text-white tracking-wider">
                  GAME PAUSED · FNAF 3
                </h2>
                <p className="font-mono-tabular text-xs text-zinc-400">
                  {nightTitle} · {hourDisplay}
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePause}
                className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-3 mb-6">
              <button
                type="button"
                onClick={onTogglePause}
                className="px-5 py-2.5 bg-zinc-100 hover:bg-white text-zinc-950 font-display text-lg font-bold tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>RESUME SHIFT</span>
              </button>
              <button
                type="button"
                onClick={onRestartNight}
                className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-display text-lg font-bold tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>RESTART NIGHT</span>
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-display text-lg font-bold tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>MAIN MENU</span>
              </button>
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
