import { describe, expect, it } from 'vitest';
import { checkOutcome, launch, muzzle, simulate } from '../src/physics';
import { SHOT } from '../src/config';
import type { Terrain } from '../src/terrain';

const flat: Terrain = { hillHeight: 0, hillSigma: 110 };
const hilly: Terrain = { hillHeight: 200, hillSigma: 130 };

describe('physics', () => {
  it('launches toward the opponent and upward', () => {
    expect(launch(hilly, 0, 45, 1).vel.x).toBeGreaterThan(0);
    expect(launch(hilly, 1, 45, 1).vel.x).toBeLessThan(0);
    expect(launch(hilly, 0, 45, 1).vel.y).toBeLessThan(0);
  });

  it('follows ballistic range on flat ground without wind', () => {
    const r = simulate(flat, 0, 45, 0.5, 0);
    expect(r.outcome.kind).toBe('ground');
    if (r.outcome.kind !== 'ground') return;
    const v = 0.5 * SHOT.maxSpeed;
    const expected = (v * v) / SHOT.gravity;
    expect(Math.abs(r.outcome.at.x - muzzle(flat, 0, 45).x - expected)).toBeLessThan(60);
  });

  it('wind pushes the landing point', () => {
    const calm = simulate(flat, 0, 45, 0.5, 0);
    const windy = simulate(flat, 0, 45, 0.5, 40);
    if (calm.outcome.kind !== 'ground' || windy.outcome.kind !== 'ground') throw new Error('expected ground');
    expect(windy.outcome.at.x).toBeGreaterThan(calm.outcome.at.x);
  });

  it('weak shot hits the ground', () => {
    expect(simulate(hilly, 0, 45, 0.05, 0).outcome.kind).toBe('ground');
  });

  it('some shot hits the opponent on flat ground', () => {
    let found = false;
    for (let a = 20; a <= 70 && !found; a++) {
      for (let p = 0.3; p <= 1 && !found; p += 0.01) {
        const o = simulate(flat, 0, a, p, 0).outcome;
        if (o.kind === 'hit' && o.tank === 1) found = true;
      }
    }
    expect(found).toBe(true);
  });

  it('does not end the shot above the top edge', () => {
    expect(checkOutcome({ pos: { x: 600, y: -500 }, vel: { x: 0, y: -2000 } }, hilly)).toBeNull();
  });

  it('ends the shot when leaving sideways', () => {
    expect(checkOutcome({ pos: { x: -5, y: 100 }, vel: { x: -1, y: 0 } }, hilly)).toEqual({ kind: 'out' });
  });
});
