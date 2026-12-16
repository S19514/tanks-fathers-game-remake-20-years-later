import { AIM, ROUNDS, TANK, WIND } from './config';
import type { ShotOutcome, Side } from './physics';
import { generateTerrain, type Terrain } from './terrain';

export type Mode = 'pvp' | 'pvc';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Settings {
  mode: Mode;
  difficulty: Difficulty;
  rounds: number;
}

export type Phase = 'aiming' | 'flying' | 'roundOver' | 'matchOver';

export interface MatchState {
  settings: Settings;
  round: number;
  roundWins: [number, number];
  hp: [number, number];
  turn: Side;
  starter: Side;
  terrain: Terrain;
  wind: number;
  angles: [number, number];
  phase: Phase;
  lastRoundWinner: Side | null;
}

export function parseRounds(input: unknown): number {
  if (typeof input === 'string' && input.trim() === '') {
    return ROUNDS.default;
  }
  const n = Number(input);
  if (!Number.isFinite(n)) {
    return ROUNDS.default;
  }
  return Math.min(ROUNDS.max, Math.max(ROUNDS.min, Math.floor(n)));
}

function other(side: Side): Side {
  if (side === 0) {
    return 1;
  }
  return 0;
}

function freshRound(rng: () => number): Pick<MatchState, 'terrain' | 'wind' | 'hp' | 'angles' | 'phase'> {
  return {
    terrain: generateTerrain(rng),
    wind: (rng() * 2 - 1) * WIND.maxAccel,
    hp: [TANK.maxHp, TANK.maxHp],
    angles: [AIM.startDeg, AIM.startDeg],
    phase: 'aiming',
  };
}

export function createMatch(settings: Settings, rng: () => number): MatchState {
  return {
    settings: { ...settings, rounds: parseRounds(settings.rounds) },
    round: 1,
    roundWins: [0, 0],
    turn: 0,
    starter: 0,
    lastRoundWinner: null,
    ...freshRound(rng),
  };
}

export function resolveShot(s: MatchState, outcome: ShotOutcome): MatchState {
  if (outcome.kind !== 'hit') {
    return { ...s, turn: other(s.turn), phase: 'aiming' };
  }
  const hp: [number, number] = [s.hp[0], s.hp[1]];
  hp[outcome.tank] = Math.max(0, hp[outcome.tank] - 1);
  if (hp[outcome.tank] > 0) {
    return { ...s, hp, turn: other(s.turn), phase: 'aiming' };
  }
  const winner = other(outcome.tank);
  const roundWins: [number, number] = [s.roundWins[0], s.roundWins[1]];
  roundWins[winner] += 1;
  let phase: Phase = 'roundOver';
  if (s.round >= s.settings.rounds) {
    phase = 'matchOver';
  }
  return { ...s, hp, roundWins, phase, lastRoundWinner: winner };
}

export function nextRound(s: MatchState, rng: () => number): MatchState {
  const starter = other(s.starter);
  return { ...s, ...freshRound(rng), round: s.round + 1, starter, turn: starter };
}

export function matchWinner(s: MatchState): Side | 'draw' | null {
  if (s.phase !== 'matchOver') {
    return null;
  }
  if (s.roundWins[0] > s.roundWins[1]) {
    return 0;
  }
  if (s.roundWins[1] > s.roundWins[0]) {
    return 1;
  }
  return 'draw';
}

export function isComputer(s: MatchState, side: Side): boolean {
  return s.settings.mode === 'pvc' && side === 1;
}
