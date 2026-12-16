import { describe, expect, it } from 'vitest';
import { detectLang, translate } from '../src/i18n';

describe('i18n', () => {
  it('uses the saved choice first', () => {
    expect(detectLang('en', 'pl-PL')).toBe('en');
    expect(detectLang('pl', 'en-US')).toBe('pl');
  });

  it('falls back to the browser language, English if not Polish', () => {
    expect(detectLang(null, 'pl-PL')).toBe('pl');
    expect(detectLang(null, 'de-DE')).toBe('en');
    expect(detectLang('garbage', undefined)).toBe('en');
  });

  it('fills in parameters', () => {
    expect(translate('en', 'roundWon', { name: 'Player', round: 2 })).toBe('Player wins round 2!');
    expect(translate('pl', 'roundWon', { name: 'Gracz', round: 2 })).toBe('Rundę 2 wygrywa Gracz!');
  });

  it('has no em/en dashes or arrows in any text', () => {
    for (const lang of ['pl', 'en'] as const) {
      for (const key of ['pageTitle', 'subtitle', 'helpKeys', 'helpTouch'] as const) {
        expect(translate(lang, key)).not.toMatch(/[\u2013\u2014\u2190-\u21FF]/);
      }
    }
  });
});
