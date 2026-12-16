# Czołgi — remake gry taty, 20 lat później

Prosta gra artyleryjska w przeglądarce. Dwa czołgi stoją w rogach ekranu, między nimi wzgórze, wieje wiatr. Ustawiasz lufę, ładujesz siłę spacją i strzelasz na wyczucie — toru lotu nie widać.

## Uruchomienie

```
npm install
npm run dev
```

Build produkcyjny (np. pod GitHub Pages): `npm run build` → katalog `dist/` (ścieżki względne, działa z dowolnego podkatalogu).

Testy logiki: `npm test`.

## Sterowanie

- **↑ / ↓** — podnieś / opuść lufę
- **Spacja** — trzymaj, żeby naładować siłę; puść, żeby strzelić
- **Enter** — dalej po zakończeniu rundy / meczu

## Zasady

- Tryby: gracz vs komputer (łatwy / średni / trudny) albo dwóch graczy na jednej klawiaturze.
- Każdy czołg ma 3 życia na rundę; runda kończy się po 3 trafieniach.
- Liczba rund do wyboru (1–9, domyślnie 3). Wygrywa ten, kto wygra więcej rund.
- Wzgórze i wiatr losują się na początku każdej rundy.
