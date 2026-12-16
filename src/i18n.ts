export type Lang = 'pl' | 'en';

const STRINGS = {
  pl: {
    pageTitle: 'Czołgi - remake gry taty, 20 lat później',
    title: 'Czołgi',
    subtitle: 'remake gry taty, 20 lat później',
    mode: 'Tryb',
    modePvc: 'Gracz vs komputer',
    modePvp: 'Gracz vs gracz',
    difficulty: 'Poziom',
    easy: 'łatwy',
    medium: 'średni',
    hard: 'trudny',
    rounds: 'Liczba rund',
    start: 'Start',
    helpKeys: 'strzałki góra/dół - lufa · trzymaj spację - siła, puść - strzał',
    helpTouch: '▲ / ▼ - lufa · trzymaj STRZAŁ - siła, puść - strzał',
    fire: 'STRZAŁ',
    rotate: 'Obróć telefon poziomo',
    player: 'Gracz',
    computer: 'Komputer',
    player1: 'Gracz 1',
    player2: 'Gracz 2',
    roundWon: 'Rundę {round} wygrywa {name}!',
    nextRound: 'Następna runda (Enter)',
    draw: 'Remis {score}',
    matchWon: 'Wygrywa {name}! {score}',
    playAgain: 'Zagraj ponownie (Enter)',
    hudRound: 'Runda {round}/{rounds}  ·  tura: {name}',
    wind: 'wiatr {value}',
  },
  en: {
    pageTitle: "Tanks - my dad's game remade, 20 years later",
    title: 'Tanks',
    subtitle: "my dad's game remade, 20 years later",
    mode: 'Mode',
    modePvc: 'Player vs computer',
    modePvp: 'Player vs player',
    difficulty: 'Difficulty',
    easy: 'easy',
    medium: 'medium',
    hard: 'hard',
    rounds: 'Rounds',
    start: 'Start',
    helpKeys: 'Up/Down arrows - aim · hold space - power, release - fire',
    helpTouch: '▲ / ▼ - aim · hold FIRE - power, release - fire',
    fire: 'FIRE',
    rotate: 'Turn your phone sideways',
    player: 'Player',
    computer: 'Computer',
    player1: 'Player 1',
    player2: 'Player 2',
    roundWon: '{name} wins round {round}!',
    nextRound: 'Next round (Enter)',
    draw: 'Draw {score}',
    matchWon: '{name} wins! {score}',
    playAgain: 'Play again (Enter)',
    hudRound: 'Round {round}/{rounds}  ·  turn: {name}',
    wind: 'wind {value}',
  },
} satisfies Record<Lang, Record<string, string>>;

export type StringKey = keyof typeof STRINGS.pl;

const STORAGE_KEY = 'tanks-lang';

export function detectLang(saved: string | null, browserLang: string | undefined): Lang {
  if (saved === 'pl' || saved === 'en') {
    return saved;
  }
  if (browserLang && browserLang.toLowerCase().startsWith('pl')) {
    return 'pl';
  }
  return 'en';
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

let current: Lang = typeof navigator === 'undefined' ? 'pl' : detectLang(readSaved(), navigator.language);

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Private mode etc. - the choice just won't be remembered.
  }
}

export function translate(lang: Lang, key: StringKey, params: Record<string, string | number> = {}): string {
  return STRINGS[lang][key].replace(/\{(\w+)\}/g, (match, name: string) => {
    if (name in params) {
      return String(params[name]);
    }
    return match;
  });
}

export function t(key: StringKey, params: Record<string, string | number> = {}): string {
  return translate(current, key, params);
}

// Fills every element marked with data-i18n="key" in the current language.
export function applyToPage(root: Document): void {
  root.documentElement.lang = current;
  root.title = t('pageTitle');
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n as StringKey);
  });
  root.querySelectorAll<HTMLElement>('[data-lang]').forEach((node) => {
    node.classList.toggle('active', node.dataset.lang === current);
  });
}
