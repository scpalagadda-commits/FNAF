import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Flashlight,
  Lightbulb,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Home,
  Shield,
} from 'lucide-react';
import { createNightSnapshot, stepSimulation } from '../game/aiEngine';
import { soundEngine } from '../game/audio';
import { renderCameraFeed } from '../game/cameraRenderer';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../game/constants';
import { OFFICE_MAX_PAN_PX, renderOffice } from '../game/officeRenderer';
import {
  AnimatronicId,
  CameraId,
  GameSnapshot,
  SaveData,
} from '../game/types';
import { CameraMapOverlay } from './CameraMapOverlay';
import { SettingsPanel } from './SettingsPanel';

interface GameViewProps {
  nightNumber: number;
  isCustomNight: boolean;
  saveData: SaveData;
  isPaused: boolean;
  isJumpscare: boolean;
  onTogglePause: () => void;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onTriggerJumpscare: (attacker: AnimatronicId) => void;
  onVictory: () => void;
  onRestartNight: () => void;
  onReturnToMenu: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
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
  const camBufferRef = useRef<HTMLCanvasElement | null>(null);
  const camBufferCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const leftVentBtnRef = useRef<HTMLButtonElement | null>(null);
  const rightVentBtnRef = useRef<HTMLButtonElement | null>(null);
  const deskBoxBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastHudKeyRef = useRef<string>('');

  const snapshotRef = useRef<GameSnapshot>(
    createNightSnapshot({
      nightNumber,
      isCustomNight,
      customLevels: saveData.customNightLevels,
      nightDurationSec: saveData.display.nightDurationSec,
    })
  );

  // Input flags held in refs for zero-latency 60fps reading
  const inputRef = useRef({
    ctrlKey: false,
    ctrlBtn: false,
    aKey: false,
    leftVentBtn: false,
    dKey: false,
    rightVentBtn: false,
    eKey: false,
    windBtn: false,
    arrowLeft: false,
    arrowRight: false,
    panMode: 'mouse' as 'mouse' | 'keys',
    targetPan: 0,
  });

  const [hudState, setHudState] = useState<GameSnapshot>(() => ({
    ...snapshotRef.current,
  }));

  const saveRef = useRef(saveData);
  saveRef.current = saveData;

  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;

  const jumpscareRef = useRef(isJumpscare);
  jumpscareRef.current = isJumpscare;

  const syncHudNow = useCallback(() => {
    setHudState({ ...snapshotRef.current });
  }, []);

  const toggleMonitor = useCallback(() => {
    const snap = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current) return;
    // Cannot open camera monitor while wearing disguise
    if (snap.disguiseOn) return;
    snap.monitorOpen = !snap.monitorOpen;
    snap.cameraStaticBurst = 0.9;
    soundEngine.playMonitorToggle(snap.monitorOpen);
    if (snap.monitorOpen) {
      soundEngine.playCameraStaticBurst();
    }
    syncHudNow();
  }, [syncHudNow]);

  const toggleDisguise = useCallback(() => {
    const snap = snapshotRef.current;
    if (pausedRef.current || jumpscareRef.current) return;
    snap.disguiseOn = !snap.disguiseOn;
    if (snap.disguiseOn && snap.monitorOpen) {
      snap.monitorOpen = false;
      soundEngine.playMonitorToggle(false);
    }
    soundEngine.playMaskToggle(snap.disguiseOn);
    syncHudNow();
  }, [syncHudNow]);

  const selectCamera = useCallback(
    (cam: CameraId) => {
      const snap = snapshotRef.current;
      if (pausedRef.current || jumpscareRef.current || !snap.monitorOpen) return;
      if (snap.selectedCamera !== cam) {
        snap.selectedCamera = cam;
        snap.cameraStaticBurst = 0.85;
        soundEngine.playCameraStaticBurst();
        soundEngine.playClick(740);
        syncHudNow();
      }
    },
    [syncHudNow]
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

      if (e.key === 'Control' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        inputRef.current.ctrlKey = true;
      } else if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft') {
        e.preventDefault();
        inputRef.current.arrowLeft = true;
        inputRef.current.panMode = 'keys';
      } else if (e.key === 'ArrowRight' || e.code === 'ArrowRight') {
        e.preventDefault();
        inputRef.current.arrowRight = true;
        inputRef.current.panMode = 'keys';
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) toggleMonitor();
      } else if (e.key.toLowerCase() === 'q' || e.code === 'KeyQ') {
        if (!e.repeat) toggleDisguise();
      } else if (e.key.toLowerCase() === 'a' || e.code === 'KeyA') {
        inputRef.current.aKey = true;
      } else if (e.key.toLowerCase() === 'd' || e.code === 'KeyD') {
        inputRef.current.dKey = true;
      } else if (e.key.toLowerCase() === 'e' || e.code === 'KeyE') {
        inputRef.current.eKey = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        inputRef.current.ctrlKey = false;
      }
      if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft') inputRef.current.arrowLeft = false;
      if (e.key === 'ArrowRight' || e.code === 'ArrowRight') inputRef.current.arrowRight = false;
      if (e.key.toLowerCase() === 'a' || e.code === 'KeyA') inputRef.current.aKey = false;
      if (e.key.toLowerCase() === 'd' || e.code === 'KeyD') inputRef.current.dKey = false;
      if (e.key.toLowerCase() === 'e' || e.code === 'KeyE') inputRef.current.eKey = false;
    };

    const onBlur = () => {
      inputRef.current.ctrlKey = false;
      inputRef.current.ctrlBtn = false;
      inputRef.current.arrowLeft = false;
      inputRef.current.arrowRight = false;
      inputRef.current.aKey = false;
      inputRef.current.leftVentBtn = false;
      inputRef.current.dKey = false;
      inputRef.current.rightVentBtn = false;
      inputRef.current.eKey = false;
      inputRef.current.windBtn = false;
    };

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [onTogglePause, toggleDisguise, toggleMonitor]);

  // Main 60fps Game & Canvas Render Loop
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
          const inp = inputRef.current;
          if (inp.panMode === 'keys') {
            const dir = (inp.arrowRight ? 1 : 0) - (inp.arrowLeft ? 1 : 0);
            const invert = currentSave.controls.invertPan ? -1 : 1;
            inp.targetPan = Math.max(-1, Math.min(1, inp.targetPan + dir * invert * dt * 2.5));
          }
          const leftWanted = inp.aKey || inp.leftVentBtn;
          const rightWanted = inp.dKey || inp.rightVentBtn;
          const rawPan = Math.max(
            -1,
            Math.min(1, inp.targetPan * Math.max(0.65, currentSave.display.mouseSensitivity))
          );
          const effectivePan = leftWanted ? -1 : rightWanted ? 1 : rawPan;

          const res = stepSimulation(snap, {
            dt,
            flashlightWanted: inp.ctrlKey || inp.ctrlBtn,
            leftVentWanted: leftWanted,
            rightVentWanted: rightWanted,
            windingWanted: inp.eKey || inp.windBtn,
            targetPan: effectivePan,
            rareEventsEnabled: currentSave.display.rareEventsEnabled,
          });

          if (res.victory) {
            ended = true;
            soundEngine.updateGameplayAudio({
              active: false,
              monitorOpen: false,
              onCam11: false,
              disguiseOn: false,
              ventLightActive: false,
              flashlightOn: false,
              mangleIntensity: 0,
              musicBoxLevel: 100,
              isWinding: false,
              puppetAttacking: false,
              dt,
            });
            soundEngine.playSixAmChime();
            onVictory();
          } else if (res.jumpscareBy) {
            ended = true;
            snap.monitorOpen = false;
            snap.disguiseOn = false;
            snap.disguiseTransition = 0;
            snap.jumpscareAttacker = res.jumpscareBy;
            snap.jumpscareTimer = 0.01;
            soundEngine.updateGameplayAudio({
              active: false,
              monitorOpen: false,
              onCam11: false,
              disguiseOn: false,
              ventLightActive: false,
              flashlightOn: false,
              mangleIntensity: 0,
              musicBoxLevel: 100,
              isWinding: false,
              puppetAttacking: false,
              dt,
            });
            soundEngine.playJumpscare();
            onTriggerJumpscare(res.jumpscareBy);
          } else {
            const mangle = snap.enemies[AnimatronicId.MANGLE];
            const mangleIntensity = snap.mangleInCeiling
              ? 1.0
              : mangle.location === 'RIGHT_VENT_BLIND' || mangle.location === CameraId.CAM_06
              ? 0.65
              : 0;

            soundEngine.updateGameplayAudio({
              active: true,
              monitorOpen: snap.monitorOpen,
              onCam11: snap.monitorOpen && snap.selectedCamera === CameraId.CAM_11,
              disguiseOn: snap.disguiseOn,
              ventLightActive: snap.leftVentLightOn || snap.rightVentLightOn,
              flashlightOn: snap.flashlightOn,
              mangleIntensity,
              musicBoxLevel: snap.musicBoxLevel,
              isWinding: snap.isWindingMusicBox,
              puppetAttacking: snap.puppetStage === 3,
              dt,
            });
          }
        }
      } else {
        soundEngine.updateGameplayAudio({
          active: false,
          monitorOpen: false,
          onCam11: false,
          disguiseOn: false,
          ventLightActive: false,
          flashlightOn: false,
          mangleIntensity: 0,
          musicBoxLevel: 100,
          isWinding: false,
          puppetAttacking: false,
          dt,
        });
      }

      // Render Canvas (with cached opaque 2D contexts and smooth CRT tablet flip-up transition)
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
            renderCameraFeed(ctx, snap, currentSave.display, tSec);
          } else if (m > 0.02 && !snap.jumpscareAttacker) {
            renderOffice(ctx, snap, currentSave.display, tSec, false);

            if (!camBufferRef.current) {
              const off = document.createElement('canvas');
              off.width = VIRTUAL_WIDTH;
              off.height = VIRTUAL_HEIGHT;
              camBufferRef.current = off;
              camBufferCtxRef.current = off.getContext('2d', { alpha: false });
            }
            const buf = camBufferRef.current;
            const bctx = camBufferCtxRef.current;
            if (bctx) {
              renderCameraFeed(bctx, snap, currentSave.display, tSec);
              const ease = m * m * (3 - 2 * m);
              const scaleX = 0.82 + 0.18 * ease;
              const scaleY = 0.34 + 0.66 * ease;
              const drawW = VIRTUAL_WIDTH * scaleX;
              const drawH = VIRTUAL_HEIGHT * scaleY;
              const drawX = (VIRTUAL_WIDTH - drawW) / 2;
              const drawY = (1 - ease) * VIRTUAL_HEIGHT * 0.9;

              ctx.save();
              ctx.fillStyle = `rgba(0, 0, 0, ${ease * 0.55})`;
              ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

              const bezel = 26 * (1 - ease * 0.65);
              const bezelGrad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + drawH);
              bezelGrad.addColorStop(0, '#3f3f46');
              bezelGrad.addColorStop(0.5, '#18181b');
              bezelGrad.addColorStop(1, '#09090b');
              ctx.fillStyle = bezelGrad;
              ctx.fillRect(drawX - bezel, drawY - bezel, drawW + bezel * 2, drawH + bezel * 2);
              ctx.strokeStyle = '#52525b';
              ctx.lineWidth = 3;
              ctx.strokeRect(drawX - bezel, drawY - bezel, drawW + bezel * 2, drawH + bezel * 2);

              ctx.drawImage(buf, drawX, drawY, drawW, drawH);
              ctx.restore();
            }
          } else {
            renderOffice(ctx, snap, currentSave.display, tSec, false);
          }
        }
      }

      // Directly reposition pan-anchored office buttons via DOM refs (zero React re-renders)
      const livePanPx = snap.panOffset * OFFICE_MAX_PAN_PX;
      if (leftVentBtnRef.current) {
        leftVentBtnRef.current.style.left = `${((-15 - livePanPx) / VIRTUAL_WIDTH) * 100}%`;
      }
      if (rightVentBtnRef.current) {
        rightVentBtnRef.current.style.left = `${((1455 - livePanPx) / VIRTUAL_WIDTH) * 100}%`;
      }
      if (deskBoxBtnRef.current) {
        deskBoxBtnRef.current.style.left = `${((551 - livePanPx) / VIRTUAL_WIDTH) * 100}%`;
      }

      // Sync React HUD ONLY when discrete UI-visible fields actually change
      const batPct = Math.round(snap.flashlightBattery);
      const batBars = snap.flashlightDisabledByBB ? 0 : Math.ceil((batPct / 100) * 4);
      const musicPctInt = Math.round(snap.musicBoxLevel);
      const monReady = snap.monitorTransition >= 0.85 ? 1 : 0;
      const hudKey = `${snap.currentHour}|${batBars}|${batPct <= 0 ? 1 : 0}|${musicPctInt}|${
        snap.monitorOpen ? 1 : 0
      }|${monReady}|${snap.disguiseOn ? 1 : 0}|${snap.leftVentLightOn ? 1 : 0}|${
        snap.rightVentLightOn ? 1 : 0
      }|${snap.flashlightOn ? 1 : 0}|${snap.flashlightDisabledByBB ? 1 : 0}|${
        snap.puppetStage
      }|${snap.selectedCamera}|${snap.isWindingMusicBox ? 1 : 0}|${snap.warningText ?? ''}`;

      if (hudKey !== lastHudKeyRef.current) {
        lastHudKeyRef.current = hudKey;
        setHudState({ ...snap });
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [onTriggerJumpscare, onVictory]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pausedRef.current || snapshotRef.current.monitorOpen || isJumpscare) return;
    inputRef.current.panMode = 'mouse';
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1..1
    const invert = saveData.controls.invertPan ? -1 : 1;
    inputRef.current.targetPan = Math.max(-1, Math.min(1, normX * invert));
  };

  const hourDisplay =
    hudState.currentHour === 0 ? '12 AM' : `${hudState.currentHour} AM`;
  const nightLabel = isCustomNight ? 'Custom Night' : `Night ${nightNumber}`;
  const batteryPct = Math.round(hudState.flashlightBattery);
  const batteryBars = hudState.flashlightDisabledByBB
    ? 0
    : Math.ceil((batteryPct / 100) * 4);
  const panPx = snapshotRef.current.panOffset * OFFICE_MAX_PAN_PX;
  const leftVentX = ((-15 - panPx) / VIRTUAL_WIDTH) * 100;
  const rightVentX = ((1455 - panPx) / VIRTUAL_WIDTH) * 100;
  const deskMusicBoxX = ((551 - panPx) / VIRTUAL_WIDTH) * 100;

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="relative w-screen h-screen bg-black flex items-center justify-center overflow-hidden outline-none"
      onMouseMove={handleMouseMove}
      onMouseDown={() => containerRef.current?.focus({ preventScroll: true })}
    >
      {/* 16:9 Stage Container ensuring vent buttons & HUD align cleanly with canvas geometry */}
      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] bg-black overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={VIRTUAL_WIDTH}
          height={VIRTUAL_HEIGHT}
          className="w-full h-full block"
        />

        {/* Office Interactive HUD & World-Anchored Controls (when monitor is down and not jumpscaring) */}
        {!hudState.monitorOpen && !isJumpscare && (
          <>
            {/* Left Vent Light Button (anchored beside Left Vent in panoramic world) */}
            {!hudState.disguiseOn && (
              <button
                ref={leftVentBtnRef}
                type="button"
                onMouseDown={() => {
                  inputRef.current.leftVentBtn = true;
                  soundEngine.playClick(580);
                }}
                onMouseUp={() => {
                  inputRef.current.leftVentBtn = false;
                }}
                onMouseLeave={() => {
                  inputRef.current.leftVentBtn = false;
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  inputRef.current.leftVentBtn = true;
                }}
                onTouchEnd={() => {
                  inputRef.current.leftVentBtn = false;
                }}
                disabled={hudState.flashlightDisabledByBB}
                style={{ left: `${leftVentX}%`, top: '59%' }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-2.5 border font-mono-tabular text-[11px] font-bold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  hudState.flashlightDisabledByBB
                    ? 'bg-zinc-950/70 border-zinc-800 text-zinc-600 cursor-not-allowed'
                    : hudState.leftVentLightOn
                    ? 'bg-amber-200 border-white text-zinc-950 shadow-[0_0_16px_rgba(253,224,71,0.55)]'
                    : 'bg-zinc-900/85 hover:bg-zinc-800 border-zinc-500 text-zinc-200'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>LIGHT</span>
                <span className="text-[9px] opacity-75">[A]</span>
              </button>
            )}

            {/* Right Vent Light Button (anchored beside Right Vent in panoramic world) */}
            {!hudState.disguiseOn && (
              <button
                ref={rightVentBtnRef}
                type="button"
                onMouseDown={() => {
                  inputRef.current.rightVentBtn = true;
                  soundEngine.playClick(580);
                }}
                onMouseUp={() => {
                  inputRef.current.rightVentBtn = false;
                }}
                onMouseLeave={() => {
                  inputRef.current.rightVentBtn = false;
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  inputRef.current.rightVentBtn = true;
                }}
                onTouchEnd={() => {
                  inputRef.current.rightVentBtn = false;
                }}
                disabled={hudState.flashlightDisabledByBB}
                style={{ left: `${rightVentX}%`, top: '59%' }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-2.5 border font-mono-tabular text-[11px] font-bold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  hudState.flashlightDisabledByBB
                    ? 'bg-zinc-950/70 border-zinc-800 text-zinc-600 cursor-not-allowed'
                    : hudState.rightVentLightOn
                    ? 'bg-amber-200 border-white text-zinc-950 shadow-[0_0_16px_rgba(253,224,71,0.55)]'
                    : 'bg-zinc-900/85 hover:bg-zinc-800 border-zinc-500 text-zinc-200'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>LIGHT</span>
                <span className="text-[9px] opacity-75">[D]</span>
              </button>
            )}

            {/* Desk Music Box Control (anchored directly under the desk music box, press/hold E or click-hold) */}
            {!hudState.disguiseOn && (
              <button
                ref={deskBoxBtnRef}
                type="button"
                onMouseDown={() => {
                  inputRef.current.windBtn = true;
                  soundEngine.playClick(640);
                }}
                onMouseUp={() => {
                  inputRef.current.windBtn = false;
                }}
                onMouseLeave={() => {
                  inputRef.current.windBtn = false;
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  inputRef.current.windBtn = true;
                }}
                onTouchEnd={() => {
                  inputRef.current.windBtn = false;
                }}
                disabled={hudState.puppetStage === 3}
                style={{ left: `${deskMusicBoxX}%`, top: '83.5%' }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 border font-mono-tabular text-[10px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  hudState.puppetStage === 3
                    ? 'bg-red-950/90 border-red-500 text-red-200 cursor-not-allowed'
                    : hudState.isWindingMusicBox
                    ? 'bg-emerald-700/95 border-emerald-300 text-white shadow-[0_0_14px_rgba(16,185,129,0.5)]'
                    : hudState.musicBoxLevel <= 25
                    ? 'bg-red-950/90 hover:bg-red-900 border-red-400 text-red-100'
                    : 'bg-zinc-950/85 hover:bg-zinc-800 border-zinc-500 text-zinc-100'
                }`}
              >
                <span>
                  {hudState.puppetStage === 3
                    ? 'BOX EMPTY!'
                    : hudState.isWindingMusicBox
                    ? 'WINDING... [E]'
                    : `MUSIC BOX · ${Math.round(hudState.musicBoxLevel)}% [E]`}
                </span>
              </button>
            )}
          </>
        )}

        {/* Camera Monitor Overlay (fades in smoothly once tablet locks into view) */}
        {(hudState.monitorOpen || hudState.monitorTransition >= 0.85) && !isJumpscare && (
          <div
            className={`absolute inset-0 transition-opacity duration-150 ${
              hudState.monitorTransition >= 0.85 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <CameraMapOverlay
              snapshot={hudState}
              onSelectCamera={selectCamera}
              onWindStart={() => {
                inputRef.current.windBtn = true;
              }}
              onWindEnd={() => {
                inputRef.current.windBtn = false;
              }}
              onCloseMonitor={toggleMonitor}
            />
          </div>
        )}

        {/* Persistent Retro FNAF 2 HUD (Top Left & Top Right matching reference) */}
        {!isJumpscare && (
          <>
            {/* Top Left: Segmented Flashlight Battery & Warnings */}
            <div className="absolute top-3 left-4 sm:top-5 sm:left-6 flex flex-col gap-2 pointer-events-none z-20">
              {!hudState.monitorOpen && (
                <div className="flex flex-col items-start gap-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  <span className="font-mono-tabular text-xs sm:text-sm text-white tracking-wide leading-none">
                    {hudState.flashlightDisabledByBB ? 'disabled' : 'flashlight'}
                  </span>
                  <div className="flex items-center">
                    <div className="w-20 h-7 border-2 border-white p-0.5 flex items-center gap-0.5 bg-black/40">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className={`h-full flex-1 ${
                            idx < batteryBars
                              ? batteryPct <= 20
                                ? 'bg-red-500'
                                : 'bg-white'
                              : 'bg-transparent'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="w-1.5 h-3.5 bg-white" />
                  </div>
                </div>
              )}

              {hudState.warningText && !hudState.monitorOpen && (
                <div className="bg-red-950/90 border border-red-500 px-2.5 py-1 flex items-center gap-1.5 text-red-200 font-mono-tabular text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{hudState.warningText}</span>
                </div>
              )}

              <button
                type="button"
                onClick={onTogglePause}
                className="self-start pointer-events-auto px-2 py-1 bg-black/55 hover:bg-zinc-900 border border-zinc-700/80 text-zinc-300 font-mono-tabular text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <Pause className="w-3 h-3" />
                <span>[ESC]</span>
              </button>
            </div>

            {/* Top Right: Clean Retro White Night & Hour Display */}
            <div className="absolute top-3 right-4 sm:top-5 sm:right-6 text-right pointer-events-none z-20 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              <div className="font-mono-tabular text-base sm:text-xl font-bold text-white leading-tight">
                {nightLabel}
              </div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white leading-tight mt-0.5">
                {hourDisplay}
              </div>
            </div>

            {/* Bottom Control Bar: Disguise [Q], Flashlight [CTRL], Monitor [SPACE] */}
            {!hudState.monitorOpen && (
              <div className="absolute bottom-3 inset-x-4 sm:bottom-5 sm:inset-x-8 flex items-end justify-between gap-3 pointer-events-none z-20">
                {/* Red-tinted Freddy Disguise Bar */}
                <button
                  type="button"
                  onClick={toggleDisguise}
                  className={`pointer-events-auto flex-1 max-w-xs py-3 px-4 border-2 font-mono-tabular text-xs sm:text-sm font-bold tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    hudState.disguiseOn
                      ? 'bg-red-800/95 border-red-300 text-white'
                      : 'bg-red-950/80 hover:bg-red-900/90 border-red-700/80 text-red-100'
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">
                    {hudState.disguiseOn ? 'REMOVE MASK [Q]' : 'FREDDY MASK [Q]'}
                  </span>
                </button>

                {/* Center Flashlight Hold Button (for mouse users alongside CTRL) */}
                {!hudState.disguiseOn && (
                  <button
                    type="button"
                    onMouseDown={() => {
                      inputRef.current.ctrlBtn = true;
                    }}
                    onMouseUp={() => {
                      inputRef.current.ctrlBtn = false;
                    }}
                    onMouseLeave={() => {
                      inputRef.current.ctrlBtn = false;
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      inputRef.current.ctrlBtn = true;
                    }}
                    onTouchEnd={() => {
                      inputRef.current.ctrlBtn = false;
                    }}
                    disabled={hudState.flashlightDisabledByBB || batteryPct <= 0}
                    className={`pointer-events-auto py-3 px-5 border-2 font-mono-tabular text-xs sm:text-sm font-bold tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      hudState.flashlightDisabledByBB || batteryPct <= 0
                        ? 'bg-zinc-950/80 border-zinc-800 text-zinc-600 cursor-not-allowed'
                        : hudState.flashlightOn
                        ? 'bg-amber-200 border-white text-zinc-950'
                        : 'bg-zinc-900/85 hover:bg-zinc-800 border-zinc-500 text-zinc-100'
                    }`}
                  >
                    <Flashlight className="w-4 h-4 shrink-0" />
                    <span className="whitespace-nowrap">FLASHLIGHT [CTRL]</span>
                  </button>
                )}

                {/* Slate-Blue Camera Monitor Bar */}
                <button
                  type="button"
                  onClick={toggleMonitor}
                  disabled={hudState.disguiseOn}
                  className={`pointer-events-auto flex-1 max-w-xs py-3 px-4 border-2 font-mono-tabular text-xs sm:text-sm font-bold tracking-wider flex items-center justify-center gap-2 transition-colors ${
                    hudState.disguiseOn
                      ? 'bg-zinc-950/60 border-zinc-800 text-zinc-600 cursor-not-allowed'
                      : 'bg-slate-900/85 hover:bg-slate-800 border-slate-400/80 text-slate-100 cursor-pointer'
                  }`}
                >
                  <Monitor className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">CAMERAS [SPACE]</span>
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
                  SHIFT PAUSED
                </h2>
                <p className="font-mono-tabular text-xs text-zinc-400 mt-1">
                  {nightLabel} · {hourDisplay}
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
