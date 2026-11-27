import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  Keyboard,
  Sliders,
} from 'lucide-react';
import { SaveData } from '../game/types';

interface SettingsPanelProps {
  saveData: SaveData;
  onUpdateSave: (updater: (prev: SaveData) => SaveData) => void;
  onResetProgress?: () => void;
  showResetProgress?: boolean;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  saveData,
  onUpdateSave,
  onResetProgress,
  showResetProgress = true,
}) => {
  const [tab, setTab] = useState<'audio_display' | 'controls'>('audio_display');
  const [confirmReset, setConfirmReset] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be restricted inside some preview iframes
    }
  };

  return (
    <div className="space-y-5 text-zinc-200">
      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('audio_display')}
          className={`px-3.5 py-1.5 text-xs font-mono-tabular border flex items-center gap-2 cursor-pointer transition-colors ${
            tab === 'audio_display'
              ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
              : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-zinc-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>AUDIO & DISPLAY</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('controls')}
          className={`px-3.5 py-1.5 text-xs font-mono-tabular border flex items-center gap-2 cursor-pointer transition-colors ${
            tab === 'controls'
              ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
              : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-zinc-200'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>CONTROLS GUIDE</span>
        </button>
      </div>

      {tab === 'audio_display' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Audio Column */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-mono-tabular text-xs tracking-wider text-zinc-400">
                AUDIO MIXER
              </h3>
              <button
                type="button"
                onClick={() =>
                  onUpdateSave((prev) => ({
                    ...prev,
                    audio: { ...prev.audio, muted: !prev.audio.muted },
                  }))
                }
                className={`px-2.5 py-1 text-xs font-mono-tabular border flex items-center gap-1.5 cursor-pointer ${
                  saveData.audio.muted
                    ? 'bg-red-950/80 border-red-600 text-red-200'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                }`}
              >
                {saveData.audio.muted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{saveData.audio.muted ? 'MUTED' : 'SOUND ON'}</span>
              </button>
            </div>

            <SliderRow
              label="Master Volume"
              valueText={`${Math.round(saveData.audio.masterVolume * 100)}%`}
              value={saveData.audio.masterVolume}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) =>
                onUpdateSave((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, masterVolume: v },
                }))
              }
            />
            <SliderRow
              label="Music Box & Chimes"
              valueText={`${Math.round(saveData.audio.musicVolume * 100)}%`}
              value={saveData.audio.musicVolume}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) =>
                onUpdateSave((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, musicVolume: v },
                }))
              }
            />
            <SliderRow
              label="Sound Effects"
              valueText={`${Math.round(saveData.audio.sfxVolume * 100)}%`}
              value={saveData.audio.sfxVolume}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) =>
                onUpdateSave((prev) => ({
                  ...prev,
                  audio: { ...prev.audio, sfxVolume: v },
                }))
              }
            />
          </div>

          {/* Display & Gameplay Column */}
          <div className="space-y-4">
            <h3 className="font-mono-tabular text-xs tracking-wider text-zinc-400">
              DISPLAY & PREFERENCES
            </h3>

            <SliderRow
              label="Brightness"
              valueText={`${Math.round(saveData.display.brightness * 100)}%`}
              value={saveData.display.brightness}
              min={0.7}
              max={1.45}
              step={0.05}
              onChange={(v) =>
                onUpdateSave((prev) => ({
                  ...prev,
                  display: { ...prev.display, brightness: v },
                }))
              }
            />

            <SliderRow
              label="Mouse Pan Sensitivity"
              valueText={`${saveData.display.mouseSensitivity.toFixed(1)}x`}
              value={saveData.display.mouseSensitivity}
              min={0}
              max={2}
              step={0.1}
              onChange={(v) =>
                onUpdateSave((prev) => ({
                  ...prev,
                  display: { ...prev.display, mouseSensitivity: v },
                }))
              }
            />

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-zinc-300">Night Duration</span>
              <div className="flex items-center gap-1.5">
                {[
                  { label: '7m (Std)', sec: 420 },
                  { label: '4m', sec: 240 },
                  { label: '2.5m', sec: 150 },
                ].map((opt) => (
                  <button
                    key={opt.sec}
                    type="button"
                    onClick={() =>
                      onUpdateSave((prev) => ({
                        ...prev,
                        display: { ...prev.display, nightDurationSec: opt.sec },
                      }))
                    }
                    className={`px-2.5 py-1 text-xs font-mono-tabular border cursor-pointer ${
                      saveData.display.nightDurationSec === opt.sec
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:bg-zinc-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSave((prev) => ({
                    ...prev,
                    display: {
                      ...prev.display,
                      reducedFlashing: !prev.display.reducedFlashing,
                    },
                  }))
                }
                className={`px-3 py-1.5 text-xs font-mono-tabular border cursor-pointer ${
                  saveData.display.reducedFlashing
                    ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                }`}
              >
                REDUCED FLASHING: {saveData.display.reducedFlashing ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSave((prev) => ({
                    ...prev,
                    display: {
                      ...prev.display,
                      performanceMode: !prev.display.performanceMode,
                    },
                  }))
                }
                className={`px-3 py-1.5 text-xs font-mono-tabular border cursor-pointer ${
                  saveData.display.performanceMode
                    ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                }`}
              >
                PERFORMANCE MODE: {saveData.display.performanceMode ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSave((prev) => ({
                    ...prev,
                    display: {
                      ...prev.display,
                      rareEventsEnabled: !prev.display.rareEventsEnabled,
                    },
                  }))
                }
                className={`px-3 py-1.5 text-xs font-mono-tabular border cursor-pointer ${
                  saveData.display.rareEventsEnabled
                    ? 'bg-zinc-900 border-zinc-600 text-zinc-200'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                }`}
              >
                RARE ENCOUNTERS: {saveData.display.rareEventsEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-3 py-1.5 text-xs font-mono-tabular bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center gap-1.5 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span>{isFullscreen ? 'EXIT FULLSCREEN' : 'FULLSCREEN'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          {[
            {
              title: 'FIVE NIGHTS AT FREDDY\'S 1',
              items: [
                ['Mouse / Arrow Left & Right', 'Look around the security office'],
                ['Mouse / Q & A', 'Left Security Door & Left Light'],
                ['Mouse / E & D', 'Right Security Door & Right Light'],
                ['SPACE / Monitor Bar', 'Raise or lower Camera Monitor'],
                ['ESC', 'Pause shift'],
              ],
            },
            {
              title: 'FIVE NIGHTS AT FREDDY\'S 2',
              items: [
                ['Mouse / Arrow Left & Right', 'Look around the security office'],
                ['CTRL (Hold) / Flashlight Button', 'Shine hallway beam & repel Withered Foxy'],
                ['SPACE / Bottom-Right Bar', 'Raise or lower Security Camera Monitor'],
                ['Q / Bottom-Left Red Bar', 'Put on or remove Freddy Disguise'],
                ['A / D / Vent Light Buttons', 'Inspect Left & Right Air Vents'],
                ['E (Hold) / Desk or CAM 11 Button', 'Wind the Music Box'],
              ],
            },
            {
              title: 'FIVE NIGHTS AT FREDDY\'S 3',
              items: [
                ['Mouse / Arrow Left & Right', 'Look left (doorway) & right (window/desk)'],
                ['SPACE / Monitor Bar', 'Raise or lower Camera & Vent Monitor'],
                ['PLAY AUDIO (Camera Map)', 'Attract Springtrap to nearby room'],
                ['VENT MAP / SEAL VENT', 'Inspect vents & seal shaft against Springtrap'],
                ['A / Left Maintenance Panel', 'Reboot Audio, Camera, or Ventilation systems'],
              ],
            },
          ].map((section) => (
            <div key={section.title} className="space-y-2">
              <h4 className="font-mono-tabular text-[11px] font-bold tracking-wider text-zinc-400">
                {section.title}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {section.items.map(([keyLabel, desc]) => (
                  <div
                    key={keyLabel}
                    className="bg-zinc-900/70 border border-zinc-800 px-3 py-2 flex flex-col gap-0.5"
                  >
                    <span className="font-mono-tabular text-zinc-100 font-semibold">
                      {keyLabel}
                    </span>
                    <span className="text-zinc-400">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showResetProgress && onResetProgress && (
        <div className="pt-4 border-t border-zinc-800 flex items-center justify-between gap-4">
          <span className="text-xs text-zinc-400">
            Local progress is automatically saved in your browser.
          </span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 text-xs font-mono-tabular bg-zinc-900 hover:bg-red-950 border border-zinc-700 hover:border-red-600 text-zinc-300 hover:text-red-200 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>RESET PROGRESS</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 text-xs font-mono-tabular bg-red-700 hover:bg-red-600 text-white cursor-pointer"
              >
                CONFIRM RESET
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 text-xs font-mono-tabular bg-zinc-800 text-zinc-300 cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface SliderRowProps {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  valueText,
  value,
  min,
  max,
  step,
  onChange,
}) => (
  <label className="block space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="text-zinc-300">{label}</span>
      <span className="font-mono-tabular text-zinc-400">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-zinc-200 cursor-pointer"
    />
  </label>
);
