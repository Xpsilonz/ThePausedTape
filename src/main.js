// Entry point.

// Self-hosted fonts (from npm, bundled by Vite). Each import registers one weight.
// To change a font: swap these imports AND the variables at the top of style.css.
import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import '@fontsource/noto-sans-thai/400.css';   // fallback body font
import '@fontsource/noto-sans-thai/600.css';
import '@fontsource/mali/400.css';
import '@fontsource/mali/600.css';

import * as THREE from 'three';
import { createStage } from './scene.js';
import { buildRoom } from './room.js';
import { addLighting } from './lighting.js';
import { loadFonts } from './fonts.js';
import { loadCassette, applyLabels, heightOf } from './cassette.js';
import { loadPlayer } from './player.js';
import { loadTape, loadUIText, loadMemories } from './content.js';
import { createClicker } from './interaction.js';
import { updateTweens } from './tween.js';
import { setHiddenMessage, showToast, createInspectPanel, hideLoading } from './hud.js';
import { createInspector } from './inspect.js';
import { createMemoryRetrieval } from './memory.js';
import { createTapeAudio } from './tapeAudio.js';
import { createSubtitles } from './subtitles.js';

// Fonts first: textures drawn before this would have broken Thai text.
await loadFonts();

const stage = createStage(document.getElementById('app'));
const { scene, camera, renderer } = stage;
const anisotropy = renderer.capabilities.getMaxAnisotropy();
const { tableTopY } = buildRoom(scene);

// Load content and models at the same time.
const [ui, tape, memories, cassette] = await Promise.all([
  loadUIText('th'),
  loadTape('placeholder'),
  loadMemories(),
  loadCassette(),
]);
const deck = await loadPlayer({ ui, anisotropy });

// Cassette lies on the table to the left, Side A up. Player sits to the right.
applyLabels(cassette, tape, anisotropy);
// The cassette's spot on the table: where it starts, and where it goes back to.
const tableSpot = new THREE.Vector3(-0.13, tableTopY + heightOf(cassette.root) / 2, 0.05);
cassette.root.position.copy(tableSpot);
deck.tableSpot = tableSpot;
deck.root.position.set(0.06, tableTopY, -0.02); // player's origin is at its base
scene.add(cassette.root, deck.root);

// The lamp aims at a fixed point on the table between the two.
const lampFocus = new THREE.Object3D();
lampFocus.position.set(-0.02, tableTopY, 0);
scene.add(lampFocus);
addLighting(scene, lampFocus);

// ---------- Clicking ----------
const clicker = createClicker(camera, renderer.domElement);
const inspector = createInspector({
  scene, camera, canvas: renderer.domElement, cassette, deck, tape, tableSpot, clicker,
  panel: createInspectPanel(ui.inspect),
});
// Click the cassette on the table to pick it up (only while it's not in the player).
clicker.add(cassette.root, () => inspector.pickUp(), () => !deck.tape && !deck.busy);
// Click a key to press it.
for (const [name, key] of Object.entries(deck.keys)) {
  clicker.add(key.mesh, () => deck.press(name));
}
deck.onMessage = showToast;

// ---------- Sound and subtitles ----------
const tapeAudio = createTapeAudio();
// Browsers block sound until the player interacts; the first click or key press unlocks it.
window.addEventListener('pointerdown', tapeAudio.unlock, { once: true });
window.addEventListener('keydown', tapeAudio.unlock, { once: true });
deck.onKey = tapeAudio.click;
deck.audioTime = tapeAudio.time;
const subtitles = createSubtitles();

// ---------- Retrieve a memory (clue codes) ----------
createMemoryRetrieval({
  text: ui.memory,
  memories: memories.memories,
  onFound: (code) => console.log(`Memory #${code} retrieved`), // later: unlock tapes, log evidence
});

// ---------- Every frame ----------
stage.onUpdate((dt) => {
  updateTweens(dt);
  tapeAudio.sync(deck); // start/stop the sound to match the deck...
  deck.update(dt);      // ...then move the tape, following the sound's clock
  subtitles.update(deck);
  setHiddenMessage(deck.hiddenMessage());
});

hideLoading(); // everything is ready
