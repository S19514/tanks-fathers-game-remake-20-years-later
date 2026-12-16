import { SHOT } from './config';

export type Command = 'aimUp' | 'aimDown' | 'chargeStart' | 'chargeRelease' | 'cancel';

export interface Controls {
  aimUp: boolean;
  aimDown: boolean;
  charging: boolean;
  charge: number;
  chargeHeld: boolean;
}

export function newControls(): Controls {
  return { aimUp: false, aimDown: false, charging: false, charge: 0, chargeHeld: false };
}

export function applyCommand(c: Controls, cmd: Command, active: boolean): Controls {
  switch (cmd) {
    case 'aimUp':
      return { ...c, aimUp: active };
    case 'aimDown':
      return { ...c, aimDown: active };
    case 'chargeStart':
      if (c.charging) {
        return c;
      }
      return { ...c, charging: true, charge: 0, chargeHeld: true };
    case 'chargeRelease':
      return { ...c, charging: false, chargeHeld: false };
    case 'cancel':
      return newControls();
  }
}

export function applyOffTurn(c: Controls, cmd: Command, active: boolean): Controls {
  switch (cmd) {
    case 'aimUp':
    case 'aimDown':
    case 'cancel':
      return applyCommand(c, cmd, active);
    case 'chargeStart':
      return { ...c, charging: false, charge: 0, chargeHeld: true };
    case 'chargeRelease':
      return { ...c, charging: false, charge: 0, chargeHeld: false };
  }
}

export function resumeTurn(c: Controls): Controls {
  if (c.chargeHeld && !c.charging) {
    return { ...c, charging: true, charge: 0 };
  }
  return c;
}

export function tickCharge(c: Controls, dt: number): Controls {
  if (!c.charging) {
    return c;
  }
  return { ...c, charge: Math.min(1, c.charge + dt / SHOT.chargeSeconds) };
}

export function firePower(charge: number): number | null {
  if (charge < SHOT.minPower) {
    return null;
  }
  return charge;
}

export function isFormField(target: EventTarget | null): boolean {
  if (!target) {
    return false;
  }
  const tag = (target as { tagName?: string }).tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'TEXTAREA';
}

export function keyToCommand(code: string, down: boolean): Command | null {
  if (code === 'ArrowUp') {
    return 'aimUp';
  }
  if (code === 'ArrowDown') {
    return 'aimDown';
  }
  if (code === 'Space') {
    if (down) {
      return 'chargeStart';
    }
    return 'chargeRelease';
  }
  return null;
}

export type TouchButton = 'aimUp' | 'aimDown' | 'fire';
export type TouchPhase = 'down' | 'up' | 'cancel';

// Maps an on-screen button press to the same commands the keyboard sends.
// A cancelled touch (e.g. a notification pops up) never fires a shot.
export function touchToCommand(button: string, phase: TouchPhase): [Command, boolean] | null {
  if (button === 'aimUp' || button === 'aimDown') {
    return [button, phase === 'down'];
  }
  if (button === 'fire') {
    if (phase === 'down') {
      return ['chargeStart', true];
    }
    if (phase === 'up') {
      return ['chargeRelease', false];
    }
    return ['cancel', true];
  }
  return null;
}

export function bindTouch(root: HTMLElement, onCommand: (cmd: Command, active: boolean) => void): void {
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.querySelectorAll<HTMLElement>('[data-touch]').forEach((btn) => {
    const button = btn.dataset.touch ?? '';
    let activePointer: number | null = null;
    const send = (phase: TouchPhase) => {
      const mapped = touchToCommand(button, phase);
      if (mapped) {
        onCommand(mapped[0], mapped[1]);
      }
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (activePointer !== null) {
        return;
      }
      activePointer = e.pointerId;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Not critical: capture just keeps the release on this button if the finger slides off.
      }
      btn.classList.add('pressed');
      send('down');
    });
    const end = (phase: TouchPhase) => (e: PointerEvent) => {
      if (e.pointerId !== activePointer) {
        return;
      }
      activePointer = null;
      btn.classList.remove('pressed');
      send(phase);
    };
    btn.addEventListener('pointerup', end('up'));
    btn.addEventListener('pointercancel', end('cancel'));
  });
}

export function bindKeyboard(target: Window, onCommand: (cmd: Command, active: boolean) => void): () => void {
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    const cmd = keyToCommand(e.code, down);
    if (!cmd || isFormField(e.target)) {
      return;
    }
    e.preventDefault();
    if (e.repeat) {
      return;
    }
    onCommand(cmd, down);
  };
  const onDown = onKey(true);
  const onUp = onKey(false);
  const onBlur = () => onCommand('cancel', true);
  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('blur', onBlur);
  return () => {
    target.removeEventListener('keydown', onDown);
    target.removeEventListener('keyup', onUp);
    target.removeEventListener('blur', onBlur);
  };
}
