import './style.css';
import { afterMiss, newAiMemory, planShot, solveShot, type AiMemory, type AiPlan } from './ai';
import { AIM, SHOT } from './config';
import {
  applyCommand,
  applyOffTurn,
  bindKeyboard,
  bindTouch,
  firePower,
  newControls,
  resumeTurn,
  tickCharge, type Command, type Controls } from './input';
import { checkOutcome, launch, step, type Projectile, type ShotOutcome, type Side, type Vec } from './physics';
import { drawScene, EXPLOSION_SECONDS, fitCanvas } from './render';
import { applyToPage, setLang, t, type Lang } from './i18n';
import {
  createMatch,
  isComputer,
  matchWinner,
  nextRound,
  parseRounds,
  resolveShot,
  type Difficulty,
  type MatchState,
  type Mode,
} from './rules';

const AI_THINK_SECONDS = 0.7;
const MAX_FRAME_SECONDS = 0.05;

interface AiTurn {
  plan: AiPlan;
  wait: number;
  charging: boolean;
  charge: number;
}

interface Game {
  state: MatchState | null;
  controls: Controls;
  projectile: Projectile | null;
  shooter: Side;
  accumulator: number;
  explosion: { at: Vec; t: number } | null;
  aiMemory: AiMemory;
  aiBest: AiPlan | null;
  aiTurn: AiTurn | null;
}

function el<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) {
    throw new Error(`Missing element ${selector}`);
  }
  return found;
}

const canvas = el<HTMLCanvasElement>('#game');
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
const menu = el<HTMLDivElement>('#menu');
const banner = el<HTMLDivElement>('#banner');
const bannerText = el<HTMLHeadingElement>('#banner-text');
const bannerButton = el<HTMLButtonElement>('#banner-button');
const difficultyRow = el<HTMLLabelElement>('#difficulty-row');
const difficultySelect = el<HTMLSelectElement>('#difficulty');
const roundsInput = el<HTMLInputElement>('#rounds');
const startButton = el<HTMLButtonElement>('#start');

let scale = fitCanvas(canvas).scale;
window.addEventListener('resize', () => {
  scale = fitCanvas(canvas).scale;
});

const game: Game = {
  state: null,
  controls: newControls(),
  projectile: null,
  shooter: 0,
  accumulator: 0,
  explosion: null,
  aiMemory: newAiMemory(),
  aiBest: null,
  aiTurn: null,
};

function selectedMode(): Mode {
  const checked = document.querySelector<HTMLInputElement>('input[name=mode]:checked');
  if (checked && checked.value === 'pvp') {
    return 'pvp';
  }
  return 'pvc';
}

function names(s: MatchState): [string, string] {
  if (s.settings.mode === 'pvc') {
    return [t('player'), t('computer')];
  }
  return [t('player1'), t('player2')];
}

function updateMenu(): void {
  if (selectedMode() === 'pvc') {
    difficultyRow.style.visibility = 'visible';
  } else {
    difficultyRow.style.visibility = 'hidden';
  }
}

function resetRoundState(): void {
  game.controls = newControls();
  game.explosion = null;
  game.projectile = null;
  game.accumulator = 0;
  game.aiMemory = newAiMemory();
  game.aiBest = null;
  game.aiTurn = null;
}

function startMatch(): void {
  const rounds = parseRounds(roundsInput.value);
  roundsInput.value = String(rounds);
  game.state = createMatch(
    { mode: selectedMode(), difficulty: difficultySelect.value as Difficulty, rounds },
    Math.random,
  );
  game.explosion = null;
  resetRoundState();
  menu.classList.add('hidden');
  banner.classList.add('hidden');
  startButton.blur();
}

function showBanner(s: MatchState): void {
  const n = names(s);
  if (s.phase === 'roundOver' && s.lastRoundWinner !== null) {
    bannerText.textContent = t('roundWon', { round: s.round, name: n[s.lastRoundWinner] });
    bannerButton.textContent = t('nextRound');
  } else {
    const w = matchWinner(s);
    const score = `${s.roundWins[0]} : ${s.roundWins[1]}`;
    if (w === 'draw') {
      bannerText.textContent = t('draw', { score });
    } else if (w !== null) {
      bannerText.textContent = t('matchWon', { name: n[w], score });
    }
    bannerButton.textContent = t('playAgain');
  }
  banner.classList.remove('hidden');
}

function continueFromBanner(): void {
  const s = game.state;
  if (!s) {
    return;
  }
  if (s.phase === 'roundOver') {
    game.state = nextRound(s, Math.random);
    resetRoundState();
    banner.classList.add('hidden');
  } else if (s.phase === 'matchOver') {
    banner.classList.add('hidden');
    menu.classList.remove('hidden');
    game.state = null;
    bannerButton.blur();
    startButton.focus();
    return;
  }
  bannerButton.blur();
}

function fire(side: Side, angleDeg: number, power: number): void {
  const s = game.state;
  if (!s) {
    return;
  }
  game.projectile = launch(s.terrain, side, angleDeg, power);
  game.shooter = side;
  game.accumulator = 0;
  game.state = { ...s, phase: 'flying' };
}

function humanTurn(s: MatchState): boolean {
  return s.phase === 'aiming' && !isComputer(s, s.turn);
}

function onCommand(cmd: Command, active: boolean): void {
  const s = game.state;
  if (!s || !humanTurn(s)) {
    game.controls = applyOffTurn(game.controls, cmd, active);
    return;
  }
  const wasCharging = game.controls.charging;
  game.controls = applyCommand(game.controls, cmd, active);
  if (cmd === 'chargeRelease' && wasCharging) {
    const power = firePower(game.controls.charge);
    if (power !== null) {
      fire(s.turn, s.angles[s.turn], power);
    }
    game.controls = { ...game.controls, charging: false, charge: 0 };
  }
}

function setAngle(s: MatchState, side: Side, value: number): MatchState {
  const angles: [number, number] = [s.angles[0], s.angles[1]];
  angles[side] = Math.min(AIM.maxDeg, Math.max(AIM.minDeg, value));
  return { ...s, angles };
}

function updateHuman(s: MatchState, dt: number): void {
  game.controls = resumeTurn(game.controls);
  let dir = 0;
  if (game.controls.aimUp) {
    dir += 1;
  }
  if (game.controls.aimDown) {
    dir -= 1;
  }
  if (dir !== 0) {
    game.state = setAngle(s, s.turn, s.angles[s.turn] + dir * AIM.degPerSec * dt);
  }
  game.controls = tickCharge(game.controls, dt);
}

function updateComputer(s: MatchState, dt: number): void {
  if (!game.aiTurn) {
    if (!game.aiBest) {
      game.aiBest = solveShot(s.terrain, s.wind, s.turn);
    }
    const plan = planShot(s.terrain, s.wind, s.turn, s.settings.difficulty, game.aiMemory, Math.random, game.aiBest);
    game.aiTurn = { plan, wait: AI_THINK_SECONDS, charging: false, charge: 0 };
    return;
  }
  const ai = game.aiTurn;
  if (ai.wait > 0) {
    ai.wait -= dt;
    return;
  }
  const current = s.angles[s.turn];
  const diff = ai.plan.angleDeg - current;
  if (Math.abs(diff) > 0.01) {
    const move = Math.sign(diff) * Math.min(Math.abs(diff), AIM.degPerSec * dt);
    game.state = setAngle(s, s.turn, current + move);
    return;
  }
  ai.charging = true;
  ai.charge = Math.min(ai.plan.power, ai.charge + dt / SHOT.chargeSeconds);
  if (ai.charge >= ai.plan.power) {
    fire(s.turn, ai.plan.angleDeg, ai.plan.power);
    game.aiTurn = null;
  }
}

function onShotFinished(s: MatchState, outcome: ShotOutcome): void {
  game.projectile = null;
  if (outcome.kind !== 'out') {
    game.explosion = { at: outcome.at, t: 0 };
  }
  const hitOpponent = outcome.kind === 'hit' && outcome.tank !== game.shooter;
  if (isComputer(s, game.shooter) && !hitOpponent) {
    game.aiMemory = afterMiss(game.aiMemory, s.settings.difficulty);
  }
  game.controls = { ...game.controls, charging: false, charge: 0 };
  const next = resolveShot(s, outcome);
  game.state = next;
  if (next.phase === 'roundOver' || next.phase === 'matchOver') {
    showBanner(next);
  }
}

function updateFlight(s: MatchState, dt: number): void {
  game.accumulator += dt;
  while (game.accumulator >= SHOT.dt && game.projectile) {
    game.accumulator -= SHOT.dt;
    game.projectile = step(game.projectile, s.wind, SHOT.dt);
    const outcome = checkOutcome(game.projectile, s.terrain);
    if (outcome) {
      onShotFinished(s, outcome);
    }
  }
}

function update(dt: number): void {
  if (game.explosion) {
    game.explosion.t += dt;
    if (game.explosion.t > EXPLOSION_SECONDS) {
      game.explosion = null;
    }
  }
  const s = game.state;
  if (!s) {
    return;
  }
  if (s.phase === 'flying') {
    updateFlight(s, dt);
  } else if (s.phase === 'aiming') {
    if (isComputer(s, s.turn)) {
      updateComputer(s, dt);
    } else {
      updateHuman(s, dt);
    }
  }
}

function render(): void {
  const s = game.state;
  if (!s) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1d2a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return;
  }
  let charge = game.controls.charge;
  let charging = game.controls.charging;
  if (isComputer(s, s.turn) && game.aiTurn) {
    charge = game.aiTurn.charge;
    charging = game.aiTurn.charging;
  }
  drawScene(ctx, scale, s, {
    projectile: game.projectile,
    charge,
    charging,
    explosion: game.explosion,
    names: names(s),
  });
}

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

bindKeyboard(window, onCommand);
bindTouch(el<HTMLDivElement>('#touch-controls'), onCommand);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && !banner.classList.contains('hidden')) {
    continueFromBanner();
  }
});
document.querySelectorAll<HTMLInputElement>('input[name=mode]').forEach((input) => {
  input.addEventListener('change', updateMenu);
});
startButton.addEventListener('click', startMatch);
bannerButton.addEventListener('click', continueFromBanner);
document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
  button.addEventListener('click', () => {
    setLang(button.dataset.lang as Lang);
    applyToPage(document);
    button.blur();
  });
});
applyToPage(document);
updateMenu();
requestAnimationFrame(frame);
