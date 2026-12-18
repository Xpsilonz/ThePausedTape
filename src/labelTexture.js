// Draws text onto a <canvas> and turns it into a texture for a 3D surface.
// Call loadFonts() first (see fonts.js), or Thai text may render wrong.
import * as THREE from 'three';

export function makeLabelTexture(text, {
  width = 512,            // canvas size in pixels; keep the same shape as the surface
  height = 256,
  font,                   // font family name
  weight = 400,
  color = '#2a2218',
  paper = '#e8dcc0',
  maxFontSize = 72,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Paper background
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);

  // Shrink the font until the text fits within 90% of the width.
  let size = maxFontSize;
  do {
    ctx.font = `${weight} ${size}px "${font}"`;
    size -= 2;
  } while (ctx.measureText(text).width > width * 0.9 && size > 10);

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // canvas colours are sRGB; tells Three.js so colours aren't washed out
  return texture;
}
