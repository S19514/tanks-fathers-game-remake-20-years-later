import { describe, expect, it } from 'vitest';
import { applyCommand, applyOffTurn, firePower, isFormField, keyToCommand, newControls, resumeTurn, tickCharge, touchToCommand } from '../src/input';

describe('touch buttons', () => {
  it('aim buttons hold and release like arrow keys', () => {
    expect(touchToCommand('aimUp', 'down')).toEqual(['aimUp', true]);
    expect(touchToCommand('aimUp', 'up')).toEqual(['aimUp', false]);
    expect(touchToCommand('aimDown', 'cancel')).toEqual(['aimDown', false]);
  });

  it('fire button charges on press and fires on release like space', () => {
    expect(touchToCommand('fire', 'down')).toEqual(['chargeStart', true]);
    expect(touchToCommand('fire', 'up')).toEqual(['chargeRelease', false]);
  });

  it('a cancelled touch never fires', () => {
    expect(touchToCommand('fire', 'cancel')).toEqual(['cancel', true]);
    let c = tickCharge(applyCommand(newControls(), 'chargeStart', true), 0.5);
    c = applyCommand(c, 'cancel', true);
    expect(c.charging).toBe(false);
    expect(c.charge).toBe(0);
  });

  it('unknown buttons are ignored', () => {
    expect(touchToCommand('nope', 'down')).toBeNull();
  });
});

describe('input', () => {
  it('repeated chargeStart keeps the charge', () => {
    let c = applyCommand(newControls(), 'chargeStart', true);
    c = tickCharge(c, 0.5);
    const before = c.charge;
    c = applyCommand(c, 'chargeStart', true);
    expect(c.charge).toBe(before);
    expect(c.charging).toBe(true);
  });

  it('charge caps at 1', () => {
    const c = tickCharge(applyCommand(newControls(), 'chargeStart', true), 10);
    expect(c.charge).toBe(1);
  });

  it('does not charge when not charging', () => {
    expect(tickCharge(newControls(), 1).charge).toBe(0);
  });

  it('release without start changes nothing', () => {
    expect(applyCommand(newControls(), 'chargeRelease', true)).toEqual(newControls());
  });

  it('cancel clears everything', () => {
    let c = applyCommand(newControls(), 'chargeStart', true);
    c = applyCommand(c, 'aimUp', true);
    c = tickCharge(c, 0.3);
    expect(applyCommand(c, 'cancel', true)).toEqual(newControls());
  });

  it('aim flags follow key state', () => {
    let c = applyCommand(newControls(), 'aimUp', true);
    expect(c.aimUp).toBe(true);
    c = applyCommand(c, 'aimUp', false);
    expect(c.aimUp).toBe(false);
  });

  it('maps keys', () => {
    expect(keyToCommand('Space', true)).toBe('chargeStart');
    expect(keyToCommand('Space', false)).toBe('chargeRelease');
    expect(keyToCommand('ArrowUp', true)).toBe('aimUp');
    expect(keyToCommand('ArrowDown', false)).toBe('aimDown');
    expect(keyToCommand('KeyA', true)).toBeNull();
  });
});


describe('fix: menu keys and accidental taps', () => {
  it('treats form controls as form fields', () => {
    expect(isFormField({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isFormField({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(isFormField({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(true);
    expect(isFormField({ tagName: 'BODY' } as unknown as EventTarget)).toBe(false);
    expect(isFormField(null)).toBe(false);
  });

  it('ignores a tiny tap instead of firing', () => {
    expect(firePower(0.02)).toBeNull();
    expect(firePower(0.05)).toBe(0.05);
    expect(firePower(1)).toBe(1);
  });
});

describe('fix: keys held before own turn', () => {
  it('tracks aim keys off-turn without charging', () => {
    let c = applyOffTurn(newControls(), 'aimUp', true);
    c = applyOffTurn(c, 'chargeStart', true);
    expect(c.aimUp).toBe(true);
    expect(c.charging).toBe(false);
    expect(c.chargeHeld).toBe(true);
  });

  it('starts charging when own turn begins with space held', () => {
    const c = resumeTurn(applyOffTurn(newControls(), 'chargeStart', true));
    expect(c.charging).toBe(true);
    expect(c.charge).toBe(0);
  });

  it('does not start charging if space was released off-turn', () => {
    let c = applyOffTurn(newControls(), 'chargeStart', true);
    c = applyOffTurn(c, 'chargeRelease', false);
    expect(resumeTurn(c).charging).toBe(false);
  });

  it('resumeTurn keeps an ongoing charge', () => {
    const c = tickCharge(applyCommand(newControls(), 'chargeStart', true), 0.3);
    expect(resumeTurn(c).charge).toBe(c.charge);
  });

  it('release after firing does not restart charging', () => {
    let c = applyCommand(newControls(), 'chargeStart', true);
    c = applyCommand(c, 'chargeRelease', false);
    expect(resumeTurn(c).charging).toBe(false);
  });

  it('cancel clears held state off-turn too', () => {
    const c = applyOffTurn(applyOffTurn(newControls(), 'chargeStart', true), 'cancel', true);
    expect(c).toEqual(newControls());
  });
});
