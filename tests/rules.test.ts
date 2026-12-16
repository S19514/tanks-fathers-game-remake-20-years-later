import { describe, expect, it } from 'vitest';
import { createMatch, matchWinner, nextRound, parseRounds, resolveShot, type MatchState, type Settings } from '../src/rules';
import { AIM } from '../src/config';
import type { ShotOutcome } from '../src/physics';

const rng = () => 0.5;
const settings = (rounds: number): Settings => ({ mode: 'pvp', difficulty: 'easy', rounds });
const miss: ShotOutcome = { kind: 'ground', at: { x: 0, y: 0 } };
const hit = (tank: 0 | 1): ShotOutcome => ({ kind: 'hit', tank, at: { x: 0, y: 0 } });

function apply(s: MatchState, ...outs: ShotOutcome[]): MatchState {
  return outs.reduce((acc, o) => resolveShot(acc, o), s);
}

describe('parseRounds', () => {
  it.each([
    ['5', 5], [0, 1], [-3, 1], [50, 9], ['abc', 3], ['', 3], [undefined, 3], [2.7, 2],
  ])('%s -> %s', (input, expected) => {
    expect(parseRounds(input)).toBe(expected);
  });
});

describe('match', () => {
  it('starts fresh', () => {
    const s = createMatch(settings(3), rng);
    expect(s.hp).toEqual([3, 3]);
    expect(s.round).toBe(1);
    expect(s.turn).toBe(0);
    expect(s.phase).toBe('aiming');
  });

  it('alternates turns on misses', () => {
    const s = createMatch(settings(3), rng);
    expect(apply(s, miss).turn).toBe(1);
    expect(apply(s, miss, miss).turn).toBe(0);
  });

  it('self hit costs own life', () => {
    const s = apply(createMatch(settings(3), rng), hit(0));
    expect(s.hp).toEqual([2, 3]);
  });

  it('three hits end the round', () => {
    const s = apply(createMatch(settings(3), rng), hit(1), hit(1), hit(1));
    expect(s.roundWins).toEqual([1, 0]);
    expect(s.phase).toBe('roundOver');
    expect(s.lastRoundWinner).toBe(0);
  });

  it('last round ends the match', () => {
    const s = apply(createMatch(settings(1), rng), hit(1), hit(1), hit(1));
    expect(s.phase).toBe('matchOver');
    expect(matchWinner(s)).toBe(0);
  });

  it('even split is a draw', () => {
    let s = apply(createMatch(settings(2), rng), hit(1), hit(1), hit(1));
    s = nextRound(s, rng);
    s = apply(s, hit(0), hit(0), hit(0));
    expect(s.phase).toBe('matchOver');
    expect(matchWinner(s)).toBe('draw');
  });

  it('next round resets and alternates starter', () => {
    let s = apply(createMatch(settings(3), rng), hit(1), hit(1), hit(1));
    s = { ...s, angles: [10, 20] };
    s = nextRound(s, rng);
    expect(s.round).toBe(2);
    expect(s.starter).toBe(1);
    expect(s.turn).toBe(1);
    expect(s.hp).toEqual([3, 3]);
    expect(s.angles).toEqual([AIM.startDeg, AIM.startDeg]);
    expect(s.phase).toBe('aiming');
  });
});
