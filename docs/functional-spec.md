# Bot Scramble – funktionell specifikation (prototyp)

## Mål
Ett klurigt och lite stressigt tävlingsspel för 1–2 spelare, för barn och vuxna.
Webbprototypen ska prova reglerna innan en tvOS-version (SpriteKit) byggs.

## Regler
- Rutnät 13×9. Robotar kommer ur två portar och går rakt fram.
- Vid vägg svänger roboten höger, annars vänster, annars bakåt.
- Varje spelare har en bas och en markör. Robotar i basen ger poäng till ägaren.
- Spelarna lägger pilar som vänder robotar. Högst 3 samtidigt; den äldsta försvinner.
- En pil försvinner efter 10 sekunder. Man kan inte lägga på bas, port eller motståndarens pil.
- Vanlig robot +1, guldrobot +10, virusrobot halverar basägarens poäng (avrundat nedåt).
- Match 2 minuter. Flest poäng vinner, lika är oavgjort.
- Händelser ungefär var 25:e sekund: dubbel fart, basbyte, störtflod.

## Spelarlägen
- 2 spelare, eller 1 spelare mot dator (lätt, medel, svår).
- Handikapp per spelare: ingen, 4 pilar, stor bas (2 rutor), båda.

## Styrning
| | Flytta markör | Lägg pil (upp/vänster/ner/höger) | Paus |
|---|---|---|---|
| Handkontroll | styrkors eller vänster spak | Y / X / A / B | Start |
| Tangentbord spelare 1 | W A S D | T F G H | Esc |
| Tangentbord spelare 2 | piltangenter | I J K L | Esc |

## Pekskärm
Knappar visas för spelare utan handkontroll (webbläsaren känner av kontrollen först efter ett knapptryck).
Två spelare: P1 till vänster, P2 till höger (under planen i porträttläge). Mot datorn: flytta till vänster, pil till höger,
och man kan trycka eller svepa direkt på spelplanen. Kopplas en kontroll ur pausas spelet.

## Utanför prototypen
Musstyrning, nätspel, sparade resultat, banredigerare, tvOS.

## Vad provspelningen ska besvara
Är 3 pilar, 10 sekunders livslängd och 2 minuter rätt? Är händelserna roliga eller bara störande?
Räcker handikappen för barn mot vuxen?
