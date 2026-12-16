export const WORLD = { width: 1200, height: 600, groundY: 520 };
export const TANK = { leftX: 60, rightX: 1140, hitRadius: 28, barrelLength: 34, maxHp: 3 };
export const AIM = { minDeg: 5, maxDeg: 85, degPerSec: 40, startDeg: 45 };
export const SHOT = { maxSpeed: 800, gravity: 400, chargeSeconds: 1.5, dt: 1 / 120, minPower: 0.05 };
export const WIND = { maxAccel: 60 };
export const HILL = { minHeight: 120, maxHeight: 300, minSigma: 110, maxSigma: 150 };
export const ROUNDS = { min: 1, max: 9, default: 3 };
