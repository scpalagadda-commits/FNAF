import React from 'react';
import { GameView } from '../../components/GameView';
import { AnimatronicId, SaveData } from '../../game/types';

export interface FNAF2GameProps {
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

export const FNAF2Game: React.FC<FNAF2GameProps> = (props) => {
  return <GameView {...props} />;
};
