import { Vector3 } from 'three';

export interface PlayerState {
  id: string;
  color: number;
  name: string;
  level: number;
  position: [number, number, number]; // Serialized Vector3
  quaternion: [number, number, number, number]; // Serialized Quaternion
  taunt?: string;
  isDead: boolean;
  isBot?: boolean;
}

export interface Collectible {
  id: string;
  position: [number, number, number];
  value: number;
}

export interface BattleState {
  id: string;
  player1Id: string;
  player2Id: string;
  player1Name: string;
  player2Name: string;
  player1Level: number;
  player2Level: number;
  stage: number; // 0: Start, 1: Roll 1, 2: Roll 2, 3: Roll 3, 4: Result
  rollsP1: number[];
  rollsP2: number[];
  nextUpdate: number; // Timestamp
}

export interface GameState {
  players: PlayerState[];
  collectibles: Collectible[];
  battles: BattleState[];
  status: 'waiting' | 'playing' | 'gameover';
  winner?: string;
}

export interface CombatEvent {
  winnerId: string;
  loserId: string;
  rollWinner: number;
  rollLoser: number;
  commentary?: string;
}