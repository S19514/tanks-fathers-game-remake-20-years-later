import { AIM } from './config';
import { simulate, tankPos, type Side } from './physics';
import type { Difficulty } from './rules';
import type { Terrain } from './terrain';

export interface AiPlan {
  angleDeg: number;
  power: number;
}

export interface AiMemory {
  errorScale: number;
}

const ERROR: Record<Difficulty, { angle: number; power: number }> = {
  easy: { angle: 10, power: 0.12 },
  medium: { angle: 5, power: 0.06 },
  hard: { angle: 3, power: 0.04 },
};

const MIN_ANGLE = AIM.minDeg + 5;
const MAX_ANGLE = AIM.maxDeg - 5;
const MIN_POWER = 0.2;

export function newAiMemory(): AiMemory {
  return { errorScale: 1 };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function score(t: Terrain, wind: number, side: Side, angleDeg: number, power: number): number {
  let target: Side = 0;
  if (side === 0) {
    target = 1;
  }
  const goal = tankPos(t, target);
  const { path, outcome } = simulate(t, side, angleDeg, power, wind);
  let closest = Infinity;
  for (const p of path) {
    closest = Math.min(closest, Math.hypot(p.x - goal.x, p.y - goal.y));
  }
  if (outcome.kind === 'hit' && outcome.tank === side) {
    return closest + 10000;
  }
  return closest;
}

function search(
  t: Terrain,
  wind: number,
  side: Side,
  angles: [number, number, number],
  powers: [number, number, number],
): AiPlan {
  let best: AiPlan = { angleDeg: AIM.startDeg, power: 0.5 };
  let bestScore = Infinity;
  for (let a = angles[0]; a <= angles[1] + 1e-9; a += angles[2]) {
    for (let p = powers[0]; p <= powers[1] + 1e-9; p += powers[2]) {
      const s = score(t, wind, side, a, p);
      if (s < bestScore) {
        bestScore = s;
        best = { angleDeg: a, power: p };
      }
    }
  }
  return best;
}

export function solveShot(t: Terrain, wind: number, side: Side): AiPlan {
  const coarse = search(t, wind, side, [MIN_ANGLE, MAX_ANGLE, 2], [MIN_POWER, 1, 0.02]);
  return search(
    t,
    wind,
    side,
    [clamp(coarse.angleDeg - 2, MIN_ANGLE, MAX_ANGLE), clamp(coarse.angleDeg + 2, MIN_ANGLE, MAX_ANGLE), 0.5],
    [clamp(coarse.power - 0.03, MIN_POWER, 1), clamp(coarse.power + 0.03, MIN_POWER, 1), 0.005],
  );
}

export function planShot(
  t: Terrain,
  wind: number,
  side: Side,
  d: Difficulty,
  mem: AiMemory,
  rng: () => number,
  best?: AiPlan,
): AiPlan {
  const ideal = best ?? solveShot(t, wind, side);
  const err = ERROR[d];
  const angleErr = (rng() * 2 - 1) * err.angle * mem.errorScale;
  const powerErr = (rng() * 2 - 1) * err.power * mem.errorScale;
  return {
    angleDeg: clamp(ideal.angleDeg + angleErr, AIM.minDeg, AIM.maxDeg),
    power: clamp(ideal.power + powerErr, 0, 1),
  };
}

export function afterMiss(mem: AiMemory, d: Difficulty): AiMemory {
  if (d === 'hard') {
    return { errorScale: mem.errorScale * 0.5 };
  }
  return { ...mem };
}
