# CLAUDE.md: The Paused Tape

## What this is
**The Paused Tape: A Remaining Resonance** (working title: The Paused Tape: บทเพลงที่ยังหมุนอยู่)

This is a single-player web game. It's a narrative mystery and card-puzzle adventure inspired by the life, music and passing of Joe, the vocalist of the Thai band Pause. The player is a devoted fan and collector who investigates memories through a collection of cassette tapes. **The cassettes are the core mechanic, not decoration.**

Emotional arc: melancholy and mystery → discovery and reflection → acceptance and healing.
Visual direction: photorealistic vintage analog look. Worn plastic, handwritten labels, dark rooms, cinematic lighting.

## About me
- I'm a beginner at game dev. I can program, but I've never built a proper game or done much 3D.
- Dev machine: Fedora Linux. Give me Linux/bash commands.
- I plan and design in a separate chat. This repo is where we build.

## How to work with me
- Work in small steps. Build one feature, then stop so I can test it.
- Before writing code, say which files you'll create or change and why.
- Explain game-dev and Three.js terms in plain language the first time they come up.
- Don't dump huge amounts of code at once.
- Give me exact commands to copy and run.
- A working version beats clever architecture. Keep it simple, but structured enough to swap in real assets later.
- Use placeholders (simple geometry, dummy audio) instead of waiting for final assets.

## Tech rules
- **Vanilla JavaScript** (ES modules), HTML, CSS
- **Three.js** for 3D, **Vite** for the dev server and builds
- **No React or other frameworks, and no backend**, unless there's a strong reason and I agree to it
- 3D models: **GLB/GLTF** (made or fixed in Blender)
- Content (tapes, dialogue, subtitles, puzzles, events): **JSON files**, never hard-coded

## Language: Thai first
- Thai is the base language. All player-facing text lives in JSON so English can be added later as a second file.
- Fonts: a Thai body font (e.g. Noto Sans Thai or IBM Plex Sans Thai) and a Thai handwriting font for labels and clues (e.g. Mali, Itim or Charmonman).
- Thai has no spaces between words. Use `Intl.Segmenter('th', { granularity: 'word' })` for line breaks and typewriter effects.
- When drawing Thai text onto canvas textures (cassette labels), **wait for the font to load first** (`document.fonts.load(...)`), or the vowels and tone marks render wrong.

## 3D cassette requirements
- Reels must be **separate objects** so they can rotate on their own.
- Side A and Side B must both be inspectable (flip and rotate 360°).
- Labels must be editable, so use separate meshes or textures and don't bake them in.
- Clues need exact, known positions on the model.
- Keep it light enough to run well in a browser.
- Function comes before looks.

## Roadmap (current phase in bold)
1. Technical foundation: Vite + Three.js, Thai fonts, dark scene with lighting ✔
2. Placeholder 3D cassette: box body, two separately rotating reels, Thai labels on A and B ✔
3. **Inspection**: drag to rotate, flip sides, scroll or pinch to zoom, find clues
4. Audio and subtitles: Play / Pause / FF / Rewind, segmented tapes that auto-pause, Rewind lock and unlock, synced Thai subtitles, transcript backlog
5. Artifact events: timed events in the tape JSON make objects appear (e.g. a newspaper), starting as a zoomable 2D overlay. Example: `{ "time": 42.5, "type": "showArtifact", "id": "newspaper_p15" }`
6. Collection grid and puzzles: locked and unlocked slots, out-of-order selection (#01 → #15)
7. Integrate the story (#00, #01, then #15 onward)
8. Final art and audio
9. Polish

## Story canon
The story is written in a separate doc, and I'll paste the relevant parts when needed. **Do not invent, rewrite or change story content.** Use placeholder text if something isn't written yet, and ask me.

Already written: Intro (name input), Collection #00 (02/SEP/1996), Collection #01 (20 FEB 2002, 4 segments, "page 15" clue). Collection #15 onward isn't written yet.