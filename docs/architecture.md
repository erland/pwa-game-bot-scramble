# Arkitektur

Statisk PWA utan beroenden eller byggsteg (ES-moduler och canvas).

| Fil | Ansvar |
|---|---|
| `src/game.js` | Spelregler. Deterministisk (seedad slump), ingen DOM. Förlaga för en Swift-port. |
| `src/boards.js` | Banor, vänster/höger-speglade för rättvisa |
| `src/ai.js` | Datormotståndare; spårar robotarnas väg och väljer pil |
| `src/input.js` | Tangentbord och Gamepad API till gemensamma kommandon |
| `src/touch.js` | Pekknappar och regeln för när de visas |
| `src/render.js` | Ritning på canvas |
| `src/main.js` | Menyer, spelloop, ljud, service worker |
| `sw.js` | Offline-cache; cachenamnet sätts vid publicering |

Spelet uppdateras i fasta steg om 1/60 s. Enhetstester körs med `node --test`.
