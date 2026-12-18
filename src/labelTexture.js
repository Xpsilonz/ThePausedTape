// Draws text and icons onto a <canvas> and turns it into a texture for a 3D surface.
// Call loadFonts() first (see fonts.js), or Thai text may render wrong.
import * as THREE from 'three';
import { FONTS } from './fonts.js';

function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // canvas colours are sRGB; without this they look washed out
  texture.flipY = false; // models from Blender (glTF) expect the image's top row at UV v=0
  return texture;
}

// Pick the largest font size (up to maxSize) where the text fits in maxWidth.
function fitFont(ctx, text, maxWidth, maxSize, family, weight = 400) {
  let size = maxSize;
  do {
    ctx.font = `${weight} ${size}px "${family}"`;
    size -= 2;
  } while (ctx.measureText(text).width > maxWidth && size > 10);
}

// ---------- Cassette label ----------
// Canvas matches the label sheet in Blender: 90 × 54 mm, with the window hole in the middle.
// In canvas pixels: top strip y 0–170, bottom strip y 443–614, left cell x 0–148.
const LABEL = { w: 1024, h: 614, topStrip: [0, 170], bottomStrip: [443, 614], sideCell: [0, 148] };

export function makeCassetteLabel({ side, title = '', notes = '' }) {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL.w;
  canvas.height = LABEL.h;
  const ctx = canvas.getContext('2d');

  // Paper
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 0, LABEL.w, LABEL.h);

  // Printed ruled lines in the strips, like a blank cassette label
  ctx.strokeStyle = 'rgba(120, 90, 60, 0.35)';
  ctx.lineWidth = 2;
  for (const y of [130, 560, 600]) {
    ctx.beginPath();
    ctx.moveTo(170, y);
    ctx.lineTo(LABEL.w - 40, y);
    ctx.stroke();
  }
  // Coloured printed band along the top edge
  ctx.fillStyle = '#7a3b2a';
  ctx.fillRect(0, 0, LABEL.w, 18);

  // Big printed side letter in the left cell
  ctx.fillStyle = '#7a3b2a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 150px "${FONTS.body}"`;
  ctx.fillText(side, 74, LABEL.h / 2);

  // Handwritten title (top strip) and notes (bottom strip), in pen colour
  ctx.fillStyle = '#1f2a4a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  fitFont(ctx, title, LABEL.w - 230, 92, FONTS.hand);
  ctx.fillText(title, 180, 122);
  fitFont(ctx, notes, LABEL.w - 230, 60, FONTS.hand);
  ctx.fillText(notes, 180, 548);

  return toTexture(canvas);
}

// ---------- Piano key top: icon + small Thai word ----------
// Canvas has the same shape as the key top (16 × 26 mm). The key's sides sample the
// bottom-left corner, so the background colour also colours the sides.
const ICONS = {
  Rec: (c) => { c.fillStyle = '#b3261e'; c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.fill(); },
  Play: (c) => tri(c, -14, 1),
  Rewind: (c) => { tri(c, 2, -1); tri(c, -22, -1); },
  FastForward: (c) => { tri(c, -24, 1); tri(c, 0, 1); },
  Pause: (c) => { c.fillRect(-18, -22, 12, 44); c.fillRect(6, -22, 12, 44); },
  StopEject: (c) => {
    c.beginPath(); c.moveTo(-22, 2); c.lineTo(0, -24); c.lineTo(22, 2); c.fill(); // eject arrow
    c.fillRect(-22, 10, 44, 9);                                                // bar under it
  },
};
function tri(c, x, dir) { // a triangle 24 px wide pointing right (dir 1) or left (dir -1)
  c.beginPath();
  if (dir > 0) { c.moveTo(x, -20); c.lineTo(x + 24, 0); c.lineTo(x, 20); }
  else { c.moveTo(x + 24, -20); c.lineTo(x, 0); c.lineTo(x + 24, 20); }
  c.fill();
}

export function makeKeyCap(name, word) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 208;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = name === 'Rec' ? '#c9b8a8' : '#cfc8b8';
  ctx.fillRect(0, 0, 128, 208);

  ctx.save();
  ctx.translate(64, 80);
  ctx.fillStyle = '#2a2622';
  ICONS[name]?.(ctx);
  ctx.restore();

  ctx.fillStyle = '#2a2622';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, word, 116, 30, FONTS.body, 600);
  ctx.fillText(word, 64, 160);
  return toTexture(canvas);
}

// ---------- Tape counter: three number wheels ----------
// Returns the texture plus a set(n) function to redraw it.
export function makeCounter() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 83; // same shape as the counter window (34 × 11 mm)
  const ctx = canvas.getContext('2d');
  const texture = toTexture(canvas);
  let shown = null;

  function set(n) {
    const text = String(n).padStart(3, '0');
    if (text === shown) return; // only redraw when the number changes
    shown = text;
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, 256, 83);
    ctx.font = `600 62px "${FONTS.body}"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const x = 22 + i * 74;
      ctx.fillStyle = '#e9e4d6';                   // white wheel
      ctx.fillRect(x, 6, 64, 71);
      ctx.fillStyle = '#151515';
      ctx.fillText(text[i], x + 32, 46);
    }
    texture.needsUpdate = true; // tell Three.js to re-upload the canvas
  }
  set(0);
  return { texture, set };
}
