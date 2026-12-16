import { TANK, WIND, WORLD } from './config';
import { t } from './i18n';
import { muzzle, tankPos, type Projectile, type Side, type Vec } from './physics';
import type { MatchState } from './rules';
import { surfaceY } from './terrain';

export interface View {
  projectile: Projectile | null;
  charge: number;
  charging: boolean;
  explosion: { at: Vec; t: number } | null;
  names: [string, string];
}

const COLORS: [string, string] = ['#3f8f3a', '#c2453b'];
export const EXPLOSION_SECONDS = 0.5;

export function fitCanvas(canvas: HTMLCanvasElement): { scale: number } {
  const ratio = WORLD.width / WORLD.height;
  let cssWidth = window.innerWidth;
  let cssHeight = cssWidth / ratio;
  if (cssHeight > window.innerHeight) {
    cssHeight = window.innerHeight;
    cssWidth = cssHeight * ratio;
  }
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  return { scale: canvas.width / WORLD.width };
}

function drawSky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, '#6fa8dc');
  g.addColorStop(1, '#d9ecf7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
}

function drawTerrain(ctx: CanvasRenderingContext2D, s: MatchState): void {
  ctx.beginPath();
  ctx.moveTo(0, WORLD.height);
  for (let x = 0; x <= WORLD.width; x += 4) {
    ctx.lineTo(x, surfaceY(s.terrain, x));
  }
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, WORLD.groundY - 300, 0, WORLD.height);
  g.addColorStop(0, '#5d9b3a');
  g.addColorStop(1, '#3b6324');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#2d4d1b';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTank(ctx: CanvasRenderingContext2D, s: MatchState, side: Side): void {
  const pos = tankPos(s.terrain, side);
  const tip = muzzle(s.terrain, side, s.angles[side]);
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = COLORS[side];
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 11, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(pos.x - 24, pos.y, 48, 12);
  ctx.strokeRect(pos.x - 24, pos.y, 48, 12);
  ctx.fillStyle = '#333';
  for (let i = -18; i <= 18; i += 12) {
    ctx.beginPath();
    ctx.arc(pos.x + i, pos.y + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.hp[side] === 0) {
    ctx.fillStyle = 'rgba(30, 30, 30, 0.55)';
    ctx.fillRect(pos.x - 26, pos.y - 13, 52, 31);
  }
}

function drawActiveInfo(ctx: CanvasRenderingContext2D, s: MatchState, view: View): void {
  if (s.phase !== 'aiming') {
    return;
  }
  const side = s.turn;
  const pos = tankPos(s.terrain, side);
  ctx.fillStyle = COLORS[side];
  ctx.beginPath();
  ctx.moveTo(pos.x - 8, pos.y - 62);
  ctx.lineTo(pos.x + 8, pos.y - 62);
  ctx.lineTo(pos.x, pos.y - 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(s.angles[side])}°`, pos.x, pos.y - 68);
  const barW = 90;
  const barX = Math.min(WORLD.width - barW - 6, Math.max(6, pos.x - barW / 2));
  const barY = WORLD.height - 30;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(barX, barY, barW, 14);
  if (view.charging || view.charge > 0) {
    const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    g.addColorStop(0, '#f6d743');
    g.addColorStop(1, '#e2452f');
    ctx.fillStyle = g;
    ctx.fillRect(barX, barY, barW * view.charge, 14);
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(barX, barY, barW, 14);
}

function drawHud(ctx: CanvasRenderingContext2D, s: MatchState, view: View): void {
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textBaseline = 'top';
  for (const side of [0, 1] as Side[]) {
    const hearts = '♥'.repeat(s.hp[side]) + '♡'.repeat(TANK.maxHp - s.hp[side]);
    const text = `${view.names[side]}  ${hearts}  [${s.roundWins[side]}]`;
    ctx.fillStyle = COLORS[side];
    if (side === 0) {
      ctx.textAlign = 'left';
      ctx.fillText(text, 16, 14);
    } else {
      ctx.textAlign = 'right';
      ctx.fillText(text, WORLD.width - 16, 14);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1c2b3a';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(t('hudRound', { round: s.round, rounds: s.settings.rounds, name: view.names[s.turn] }), WORLD.width / 2, 12);
  drawWind(ctx, s.wind);
  ctx.textBaseline = 'alphabetic';
}

function drawWind(ctx: CanvasRenderingContext2D, wind: number): void {
  const cx = WORLD.width / 2;
  const cy = 52;
  const strength = Math.abs(wind) / WIND.maxAccel;
  const len = 10 + strength * 70;
  ctx.fillStyle = '#1c2b3a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(t('wind', { value: Math.round(strength * 10) }), cx, cy + 10);
  if (strength < 0.03) {
    return;
  }
  let dir = 1;
  if (wind < 0) {
    dir = -1;
  }
  ctx.strokeStyle = '#1c2b3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - (dir * len) / 2, cy);
  ctx.lineTo(cx + (dir * len) / 2, cy);
  ctx.lineTo(cx + (dir * len) / 2 - dir * 8, cy - 6);
  ctx.moveTo(cx + (dir * len) / 2, cy);
  ctx.lineTo(cx + (dir * len) / 2 - dir * 8, cy + 6);
  ctx.stroke();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile | null): void {
  if (!p) {
    return;
  }
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(p.pos.x, p.pos.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawExplosion(ctx: CanvasRenderingContext2D, e: View['explosion']): void {
  if (!e) {
    return;
  }
  const k = Math.min(1, e.t / EXPLOSION_SECONDS);
  ctx.fillStyle = `rgba(255, ${Math.round(160 - 100 * k)}, 40, ${1 - k})`;
  ctx.beginPath();
  ctx.arc(e.at.x, e.at.y, 8 + 32 * k, 0, Math.PI * 2);
  ctx.fill();
}

export function drawScene(ctx: CanvasRenderingContext2D, scale: number, s: MatchState, view: View): void {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawSky(ctx);
  drawTerrain(ctx, s);
  drawTank(ctx, s, 0);
  drawTank(ctx, s, 1);
  drawActiveInfo(ctx, s, view);
  drawProjectile(ctx, view.projectile);
  drawExplosion(ctx, view.explosion);
  drawHud(ctx, s, view);
}

