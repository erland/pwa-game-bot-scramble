# Bot Scramble

Led robotarna till din bas med pilar. Tävlingsspel för 1–2 spelare; webbprototyp (PWA) inför en tvOS-version.

## Kör lokalt
    npm start      # öppna http://localhost:8080
    npm test

Spelet behöver serveras över HTTP (inte öppnas som fil). Offline och installation kräver `localhost` eller HTTPS.

Regler och styrning: [docs/functional-spec.md](docs/functional-spec.md).
Arkitektur: [docs/architecture.md](docs/architecture.md).

## Publicering
Allt som mergas till `main` testas och publiceras till GitHub Pages (`.github/workflows/deploy.yml`).
Arbetsflödet sätter cachenamnet i `sw.js` efter commiten, så nya versioner hämtas automatiskt
(spelet byter vid nästa omladdning).
