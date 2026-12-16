import { SHOT, TANK, WORLD } from './config';
import { surfaceY, type Terrain } from './terrain';

export type Side = 0 | 1;

export interface Vec {
  x: number;
  y: number;
}

export interface Projectile {
  pos: Vec;
  vel: Vec;
}

export type ShotOutcome =
  | { kind: 'hit'; tank: Side; at: Vec }
  | { kind: 'ground'; at: Vec }
  | { kind: 'out' };

const MAX_STEPS = 20000;

function direction(side: Side): number {
  if (side === 0) {
    return 1;
  }
  return -1;
}

export function tankPos(t: Terrain, side: Side): Vec {
  let x = TANK.rightX;
  if (side === 0) {
    x = TANK.leftX;
  }
  return { x, y: surfaceY(t, x) - 10 };
}

export function muzzle(t: Terrain, side: Side, angleDeg: number): Vec {
  const base = tankPos(t, side);
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: base.x + direction(side) * Math.cos(rad) * TANK.barrelLength,
    y: base.y - Math.sin(rad) * TANK.barrelLength,
  };
}

export function launch(t: Terrain, side: Side, angleDeg: number, power: number): Projectile {
  const rad = (angleDeg * Math.PI) / 180;
  const speed = power * SHOT.maxSpeed;
  return {
    pos: muzzle(t, side, angleDeg),
    vel: { x: direction(side) * Math.cos(rad) * speed, y: -Math.sin(rad) * speed },
  };
}

export function step(p: Projectile, windAccel: number, dt: number): Projectile {
  const vel = { x: p.vel.x + windAccel * dt, y: p.vel.y + SHOT.gravity * dt };
  return { pos: { x: p.pos.x + vel.x * dt, y: p.pos.y + vel.y * dt }, vel };
}

export function checkOutcome(p: Projectile, t: Terrain): ShotOutcome | null {
  for (const side of [0, 1] as Side[]) {
    const tank = tankPos(t, side);
    if (Math.hypot(p.pos.x - tank.x, p.pos.y - tank.y) <= TANK.hitRadius) {
      return { kind: 'hit', tank: side, at: { ...p.pos } };
    }
  }
  if (p.pos.x < 0 || p.pos.x > WORLD.width || p.pos.y > WORLD.height) {
    return { kind: 'out' };
  }
  if (p.pos.y >= surfaceY(t, p.pos.x)) {
    return { kind: 'ground', at: { ...p.pos } };
  }
  return null;
}

export function simulate(
  t: Terrain,
  side: Side,
  angleDeg: number,
  power: number,
  windAccel: number,
): { path: Vec[]; outcome: ShotOutcome } {
  let p = launch(t, side, angleDeg, power);
  const path: Vec[] = [p.pos];
  for (let i = 0; i < MAX_STEPS; i++) {
    p = step(p, windAccel, SHOT.dt);
    path.push(p.pos);
    const outcome = checkOutcome(p, t);
    if (outcome) {
      return { path, outcome };
    }
  }
  return { path, outcome: { kind: 'out' } };
}
