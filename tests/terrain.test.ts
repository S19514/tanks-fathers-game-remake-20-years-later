import { describe, expect, it } from 'vitest';
import { generateTerrain, surfaceY } from '../src/terrain';
import { TANK, WORLD } from '../src/config';

describe('terrain', () => {
  it('generates hill within configured range', () => {
    const low = generateTerrain(() => 0);
    expect(low.hillHeight).toBe(120);
    expect(low.hillSigma).toBe(110);
    const high = generateTerrain(() => 0.999);
    expect(high.hillHeight).toBeGreaterThan(299);
    expect(high.hillSigma).toBeGreaterThan(149);
  });

  it('peaks in the middle', () => {
    const t = generateTerrain(() => 0.5);
    expect(surfaceY(t, 600)).toBe(WORLD.groundY - t.hillHeight);
  });

  it('keeps corners flat', () => {
    const t = generateTerrain(() => 0.999);
    expect(surfaceY(t, TANK.leftX)).toBeGreaterThan(519);
    expect(surfaceY(t, TANK.rightX)).toBeGreaterThan(519);
  });
});
