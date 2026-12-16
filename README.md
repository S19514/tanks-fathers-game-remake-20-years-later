# Tanks - a remake of my dad's game, 20 years later

A simple artillery game that runs in the browser. Two tanks sit on opposite sides of the screen with a hill between them, and there's wind. You aim the barrel, hold space to build up power and fire by feel - the shot's path isn't shown.

Play it here: https://s19514.github.io/tanks-fathers-game-remake-20-years-later/

## Running locally

```
npm install
npm run dev
```

Production build: `npm run build` -> output goes to `dist/`. Paths are relative, so it works from any subfolder (e.g. GitHub Pages).

Tests: `npm test`

## Controls

- **Up / Down arrow** - raise / lower the barrel
- **Space** - hold to charge power, release to fire
- **Enter** - continue after a round or match ends

## Rules

- Modes: player vs computer (easy, medium or hard) or two players on one keyboard.
- Each tank has 3 lives per round, so a round ends after 3 hits.
- You pick the number of rounds (1-9, default 3). Whoever wins more rounds wins the match.
- The hill and wind are randomized at the start of every round.
