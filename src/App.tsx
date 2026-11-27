import { useCallback, useEffect, useRef, useState } from 'react';
import { GameSelectionMenu } from './components/GameSelectionMenu';
import {
  GameOverScreen,
  NightIntroScreen,
  VictoryScreen,
} from './components/NightOverlays';
import { soundEngine } from './game/audio';
import { ANIMATRONIC_NAMES, DEATH_TIPS } from './game/constants';
import {
  loadSaveData,
  persistSaveData,
  resetProgressData,
} from './game/storage';
import { AnimatronicId, GameId, SaveData, ScreenMode } from './game/types';
import { FNAF1Game } from './games/fnaf1/FNAF1Game';
import { FNAF2Game } from './games/fnaf2/FNAF2Game';
import { FNAF3Game } from './games/fnaf3/FNAF3Game';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [activeGame, setActiveGame] = useState<GameId>(GameId.FNAF2);
  const [screen, setScreen] = useState<ScreenMode>(ScreenMode.MAIN_MENU);
  const [activeNight, setActiveNight] = useState<number>(1);
  const [isCustomNight, setIsCustomNight] = useState<boolean>(false);
  const [runId, setRunId] = useState<number>(1);
  const [attackerInfo, setAttackerInfo] = useState<{ name: string; tip: string }>({
    name: 'Animatronic',
    tip: 'Watch the cameras and react quickly.',
  });

  const introTimerRef = useRef<number | null>(null);
  const jumpscareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    soundEngine.applySettings(saveData.audio);
  }, [saveData.audio]);

  useEffect(() => {
    return () => {
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
      if (jumpscareTimerRef.current) window.clearTimeout(jumpscareTimerRef.current);
    };
  }, []);

  const handleUpdateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  const handleResetProgress = useCallback((gameId?: GameId) => {
    setSaveData((prev) => resetProgressData(prev, gameId));
  }, []);

  const startGame = useCallback(
    (gameId: GameId, nightNumber: number, custom: boolean) => {
      soundEngine.init();
      soundEngine.playClick(680);

      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
      if (jumpscareTimerRef.current) window.clearTimeout(jumpscareTimerRef.current);

      setActiveGame(gameId);
      setActiveNight(nightNumber);
      setIsCustomNight(custom);
      setRunId((r) => r + 1);
      setScreen(ScreenMode.NIGHT_INTRO);

      introTimerRef.current = window.setTimeout(() => {
        setScreen(ScreenMode.PLAYING);
      }, 1800);
    },
    []
  );

  const triggerGameOverSequence = useCallback((name: string, tip: string) => {
    setAttackerInfo({ name, tip });
    setScreen(ScreenMode.JUMPSCARE);

    if (jumpscareTimerRef.current) window.clearTimeout(jumpscareTimerRef.current);
    jumpscareTimerRef.current = window.setTimeout(() => {
      setScreen(ScreenMode.GAME_OVER);
    }, 1050);
  }, []);

  const handleFnaf2Jumpscare = useCallback(
    (attacker: AnimatronicId) => {
      triggerGameOverSequence(ANIMATRONIC_NAMES[attacker], DEATH_TIPS[attacker]);
    },
    [triggerGameOverSequence]
  );

  const handleVictory = useCallback(() => {
    setScreen(ScreenMode.VICTORY);
    if (!isCustomNight) {
      handleUpdateSave((prev) => {
        if (activeGame === GameId.FNAF1) {
          const completed = prev.fnaf1.completedNights.includes(activeNight)
            ? prev.fnaf1.completedNights
            : [...prev.fnaf1.completedNights, activeNight].sort((a, b) => a - b);
          const unlocked = Math.min(6, Math.max(prev.fnaf1.unlockedNight, activeNight + 1));
          return {
            ...prev,
            fnaf1: { ...prev.fnaf1, completedNights: completed, unlockedNight: unlocked },
          };
        }
        if (activeGame === GameId.FNAF3) {
          const completed = prev.fnaf3.completedNights.includes(activeNight)
            ? prev.fnaf3.completedNights
            : [...prev.fnaf3.completedNights, activeNight].sort((a, b) => a - b);
          const unlocked = Math.min(6, Math.max(prev.fnaf3.unlockedNight, activeNight + 1));
          return {
            ...prev,
            fnaf3: {
              ...prev.fnaf3,
              completedNights: completed,
              unlockedNight: unlocked,
              extrasUnlocked: prev.fnaf3.extrasUnlocked || activeNight >= 5,
            },
          };
        }
        // FNAF 2 isolated progress
        const completed = prev.completedNights.includes(activeNight)
          ? prev.completedNights
          : [...prev.completedNights, activeNight].sort((a, b) => a - b);
        const unlocked = Math.min(6, Math.max(prev.unlockedNight, activeNight + 1));
        return {
          ...prev,
          completedNights: completed,
          unlockedNight: unlocked,
        };
      });
    }
  }, [activeGame, activeNight, handleUpdateSave, isCustomNight]);

  const handleTogglePause = useCallback(() => {
    setScreen((prev) =>
      prev === ScreenMode.PLAYING
        ? ScreenMode.PAUSED
        : prev === ScreenMode.PAUSED
        ? ScreenMode.PLAYING
        : prev
    );
  }, []);

  const handleReturnToMenu = useCallback(() => {
    if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
    if (jumpscareTimerRef.current) window.clearTimeout(jumpscareTimerRef.current);
    setScreen(ScreenMode.MAIN_MENU);
  }, []);

  const inActiveRun =
    screen === ScreenMode.PLAYING ||
    screen === ScreenMode.PAUSED ||
    screen === ScreenMode.JUMPSCARE;

  return (
    <main className="w-screen h-screen bg-black overflow-hidden">
      {screen === ScreenMode.MAIN_MENU && (
        <GameSelectionMenu
          saveData={saveData}
          onStartGame={startGame}
          onUpdateSave={handleUpdateSave}
          onResetProgress={handleResetProgress}
        />
      )}

      {screen === ScreenMode.NIGHT_INTRO && (
        <NightIntroScreen
          gameId={activeGame}
          nightNumber={activeNight}
          isCustomNight={isCustomNight}
        />
      )}

      {inActiveRun && activeGame === GameId.FNAF1 && (
        <FNAF1Game
          key={`fnaf1-${runId}`}
          nightNumber={activeNight}
          isCustomNight={isCustomNight}
          saveData={saveData}
          isPaused={screen === ScreenMode.PAUSED}
          isJumpscare={screen === ScreenMode.JUMPSCARE}
          onTogglePause={handleTogglePause}
          onUpdateSave={handleUpdateSave}
          onTriggerJumpscare={triggerGameOverSequence}
          onVictory={handleVictory}
          onRestartNight={() => startGame(GameId.FNAF1, activeNight, isCustomNight)}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {inActiveRun && activeGame === GameId.FNAF2 && (
        <FNAF2Game
          key={`fnaf2-${runId}`}
          nightNumber={activeNight}
          isCustomNight={isCustomNight}
          saveData={saveData}
          isPaused={screen === ScreenMode.PAUSED}
          isJumpscare={screen === ScreenMode.JUMPSCARE}
          onTogglePause={handleTogglePause}
          onUpdateSave={handleUpdateSave}
          onTriggerJumpscare={handleFnaf2Jumpscare}
          onVictory={handleVictory}
          onRestartNight={() => startGame(GameId.FNAF2, activeNight, isCustomNight)}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {inActiveRun && activeGame === GameId.FNAF3 && (
        <FNAF3Game
          key={`fnaf3-${runId}`}
          nightNumber={activeNight}
          saveData={saveData}
          isPaused={screen === ScreenMode.PAUSED}
          isJumpscare={screen === ScreenMode.JUMPSCARE}
          onTogglePause={handleTogglePause}
          onUpdateSave={handleUpdateSave}
          onTriggerJumpscare={triggerGameOverSequence}
          onVictory={handleVictory}
          onRestartNight={() => startGame(GameId.FNAF3, activeNight, false)}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {screen === ScreenMode.VICTORY && (
        <VictoryScreen
          gameId={activeGame}
          nightNumber={activeNight}
          isCustomNight={isCustomNight}
          onContinueNextNight={() =>
            startGame(activeGame, Math.min(6, activeNight + 1), false)
          }
          onMainMenu={handleReturnToMenu}
        />
      )}

      {screen === ScreenMode.GAME_OVER && (
        <GameOverScreen
          attackerName={attackerInfo.name}
          deathTip={attackerInfo.tip}
          nightNumber={activeNight}
          isCustomNight={isCustomNight}
          onRetry={() => startGame(activeGame, activeNight, isCustomNight)}
          onMainMenu={handleReturnToMenu}
        />
      )}
    </main>
  );
}
