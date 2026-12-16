import { HILL, WORLD } from './config';

export interface Terrain {
  hillHeight: number;
  hillSigma: number;
}

export function generateTerrain(rng: () => number): Terrain {
  return {
    hillHeight: HILL.minHeight + rng() * (HILL.maxHeight - HILL.minHeight),
    hillSigma: HILL.minSigma + rng() * (HILL.maxSigma - HILL.minSigma),
  };
}

export function surfaceY(t: Terrain, x: number): number {
  const center = WORLD.width / 2;
  const d = x - center;
  return WORLD.groundY - t.hillHeight * Math.exp(-(d * d) / (2 * t.hillSigma * t.hillSigma));
}
