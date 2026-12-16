# Czołgi - design

## Po co
Odtworzenie gry taty sprzed ~20 lat jako prostej gry webowej. Ma być prosta, czytelna i grywalna - nie rozbudowany projekt.

## Cele
- Dwa czołgi w lewym i prawym rogu ekranu, nieruchome.
- Gracz tylko podnosi/opuszcza lufę i strzela; siła strzału = jak długo trzyma spację.
- Tor lotu (parabola) jest niewidoczny przed strzałem - strzela się „na wyczucie”.
- Tryby: człowiek vs komputer (łatwy / średni / trudny) oraz człowiek vs człowiek (hot-seat, jedna klawiatura).

## Nie-cele
- Brak jazdy czołgami, sklepu z bronią, wielu typów pocisków, multiplayera przez sieć.
- Sterowanie dotykowe na mobile - nie teraz, ale architektura ma to umożliwić bez przepisywania.

## Anty-cele
- Gra, w której trafienie to czysta loteria (stąd widoczny pasek siły i kąt).
- Gra, w której po pierwszym trafieniu wystarczy powtarzać ten sam strzał (stąd losowe wzgórze i wiatr per runda).

## Podejścia
1. **Vite + TypeScript, canvas 2D, bez silnika** - **wybrane przez Piotra.** Typy i dev server; koszt: `npm install` + build przy deployu.
2. Czysty HTML + JS - najprostsze, bez builda; odrzucone na rzecz TS.
3. Phaser - duża zależność, za ciężkie na tę skalę.

## Zasady gry (ustalone)
- Tury naprzemienne; w hot-seat oboje używają strzałki góra/dół (lufa) i spacji (strzał). Wyraźnie widać, czyja tura.
- Podczas trzymania spacji przy czołgu rośnie pasek siły; po dojściu do max zatrzymuje się. Kąt lufy widoczny w stopniach.
- Pośrodku wzgórze o losowej wysokości; wiatr losowy (siła + kierunek, strzałka u góry). Oba losowane na początku każdej rundy.
- Każdy czołg ma 3 życia; runda kończy się, gdy któryś dostanie 3 trafienia.
- Liczba rund ustawiana na ekranie startowym, domyślnie 3. Mecz wygrywa ten, kto wygra więcej rund; przy parzystej liczbie możliwy remis.
- Pocisk kończy lot po trafieniu w czołg, teren lub wylocie poza ekran z boku/dołu (nad ekranem leci dalej).

## Komputer
Liczy „idealny” strzał (szuka kąta/siły symulując lot z uwzględnieniem wiatru i wzgórza) i dodaje błąd:
- łatwy - duży losowy błąd, nie uczy się,
- średni - mniejszy błąd,
- trudny - mały błąd i po każdym pudle koryguje się w stronę celu.
Komputer „udaje” gracza: widać, jak rusza lufą i ładuje pasek, zanim strzeli.

## Architektura (decyzje Claude'a)
- Świat w stałych jednostkach logicznych (np. 1200×600), canvas skalowany do okna z zachowaniem proporcji.
- Wejście przez warstwę poleceń (`aimUp`, `aimDown`, `chargeStart`, `chargeRelease`); klawiatura to jedno źródło, AI drugie, dotyk w przyszłości trzecie.
- Fizyka i logika gry oddzielone od rysowania, żeby dało się je testować (Vitest) bez przeglądarki.
- Grafika prosta, rysowana kodem (bez assetów): niebo, zielone wzgórze, kanciaste czołgi w dwóch kolorach, mały wybuch przy trafieniu.

## Zostawione budowniczemu
Dokładne stałe fizyki (grawitacja, max siła, tempo ładowania, zakres wiatru, zakres kąta), kolory, wygląd ekranu startowego i końcowego, rozmiar strefy trafienia czołgu.

## Repo
`C:\Users\PiotrLojko\Source\Repos\tanks-fathers-game-remake-20-years-later`, lokalny `git init`, bez commitów i remote - Piotr wrzuci na prywatnego GitHuba sam.
