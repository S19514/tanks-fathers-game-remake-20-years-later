import { describe, expect, it } from 'vitest';
import { afterMiss, newAiMemory, planShot, solveShot } from '../src/ai';
import { simulate } from '../src/physics';
import { generateTerrain } from '../src/terrain';
import { WIND } from '../src/config';
import type { Difficulty } from '../src/rules';
import { mulberry32 } from './rng';

function scenarios(count: number, seed: number) {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    terrain: generateTerrain(rng),
    wind: (rng() * 2 - 1) * WIND.maxAccel,
  }));
}

describe('ai', () => {
  it('solver finds a hit on the human tank', () => {
    for (const { terrain, wind } of scenarios(5, 1)) {
      const plan = solveShot(terrain, wind, 1);
      const outcome = simulate(terrain, 1, plan.angleDeg, plan.power, wind).outcome;
      expect(outcome).toMatchObject({ kind: 'hit', tank: 0 });
    }
  });

  it('zero error equals the solver', () => {
    const [{ terrain, wind }] = scenarios(1, 2);
    expect(planShot(terrain, wind, 1, 'medium', newAiMemory(), () => 0.5)).toEqual(solveShot(terrain, wind, 1));
  });

  it('harder levels hit more often', () => {
    const levels: Difficulty[] = ['easy', 'medium', 'hard'];
    const cases = scenarios(20, 3).map((c) => ({ ...c, best: solveShot(c.terrain, c.wind, 1) }));
    const rates = levels.map((d) => {
      const rng = mulberry32(42);
      let hits = 0;
      for (const c of cases) {
        for (let i = 0; i < 10; i++) {
          const plan = planShot(c.terrain, c.wind, 1, d, newAiMemory(), rng, c.best);
          const o = simulate(c.terrain, 1, plan.angleDeg, plan.power, c.wind).outcome;
          if (o.kind === 'hit' && o.tank === 0) hits++;
        }
      }
      return hits;
    });
    expect(rates[0]).toBeLessThan(rates[1]);
    expect(rates[1]).toBeLessThan(rates[2]);
  });

  it('hard learns from misses, others do not', () => {
    expect(afterMiss(newAiMemory(), 'hard').errorScale).toBe(0.5);
    expect(afterMiss(newAiMemory(), 'medium').errorScale).toBe(1);
    expect(afterMiss(newAiMemory(), 'easy').errorScale).toBe(1);
  });
});
