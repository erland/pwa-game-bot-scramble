# Bot Scramble

Led robotarna till din bas med pilar. Tävlingsspel för 1–2 spelare; webbprototyp (PWA) inför en tvOS-version.

## Kör lokalt
    npm start      # öppna http://localhost:8080
    npm test

Spelet behöver serveras över HTTP (inte öppnas som fil). Offline och installation kräver `localhost` eller HTTPS.

Regler och styrning: [docs/functional-spec.md](docs/functional-spec.md).
Arkitektur: [docs/architecture.md](docs/architecture.md).

Efter ändringar i filer som cachas: höj `CACHE` i `sw.js`.
