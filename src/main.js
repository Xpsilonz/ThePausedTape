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
import { loadFonts, FONTS } from './fonts.js';
import { makeLabelTexture } from './labelTexture.js';

// Fonts first: textures drawn before this would have broken Thai text.
await loadFonts();

const stage = createStage(document.getElementById('app'));
const { cassette } = buildRoom(stage.scene);
addLighting(stage.scene, cassette);

// TEMPORARY test label on top of the placeholder box (proves fonts → canvas → texture works).
// Phase 2 replaces this with real Side A / Side B labels.
const label = makeLabelTexture('ทดสอบฉลาก น้ำ ปู่ · Side A', {
  width: 512, height: 322,           // same shape as the box top (10 × 6.3 cm)
  font: FONTS.hand,
});
label.anisotropy = stage.renderer.capabilities.getMaxAnisotropy(); // keeps it sharp at an angle
// A box has 6 materials, one per face, in the order: +x, -x, +y (top), -y, +z, -z
const body = cassette.material;
const top = new THREE.MeshStandardMaterial({ map: label, roughness: 0.8 });
cassette.material = [body, body, top, body, body, body];

// Spin the placeholder slowly to show the render loop is running.
stage.onUpdate((dt) => {
  cassette.rotation.y += dt * 0.5;
});
