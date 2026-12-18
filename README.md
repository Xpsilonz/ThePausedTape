# ThePausedTape
An ordinary story-driven game

## Running it

Needs [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install      # first time only: installs Three.js and Vite
npm run dev      # starts the dev server at http://localhost:5173
```

```bash
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

## Project layout

```
index.html          page shell; loads the Google Fonts
src/
  main.js           entry point: waits for fonts, builds the scene
  scene.js          renderer, camera, resize, render loop
  room.js           placeholder room, table and cassette
  lighting.js       all lights (tune the mood here)
  fonts.js          waits for Thai fonts before drawing text
  labelTexture.js   draws text onto a canvas texture
  style.css         fonts are set here (--font-body, --font-hand)
public/
  content/          JSON: tapes, dialogue, subtitles, puzzles, events
  models/           GLB/GLTF models
  audio/            audio files
```
