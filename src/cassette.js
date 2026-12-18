// Loads the cassette model (GLB from Blender) and hands back its named parts.
// The part names are set in blender/cassette_placeholder.blend. If you rename
// something in Blender, rename it here too.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeCassetteLabel } from './labelTexture.js';

const MODEL_URL = '/models/cassette.glb';

export async function loadCassette() {
  // GLTFLoader reads a .glb file and turns it into Three.js objects (meshes, materials, empties).
  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  const root = gltf.scene.getObjectByName('Cassette');

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const part = (name) => {
    const obj = root.getObjectByName(name);
    if (!obj) console.warn(`Cassette model is missing "${name}"`);
    return obj;
  };

  return {
    root,                                   // move/rotate this to move the whole cassette
    reels: [part('Reel_L'), part('Reel_R')], // origin sits on the spin axis
    labels: { A: part('Label_A'), B: part('Label_B') },
    // Empties placed in Blender at known spots, for clues later (Phase 3).
    anchors: Object.fromEntries(
      root.children.filter((o) => o.name.startsWith('Anchor_')).map((o) => [o.name, o])
    ),
  };
}

// Turn both reels. During playback, both turn the same way.
// speed is in radians per second (about 6.3 = one turn per second).
export function spinReels(cassette, dt, speed) {
  for (const reel of cassette.reels) reel.rotation.y -= speed * dt;
}

// Draw the Side A / Side B labels from the tape's JSON.
// anisotropy keeps the text sharp when seen at a low angle.
export function applyLabels(cassette, tape, anisotropy = 1) {
  for (const side of ['A', 'B']) {
    const mesh = cassette.labels[side];
    const texture = makeCassetteLabel({ side, ...tape.sides[side].label });
    texture.anisotropy = anisotropy;
    mesh.material.map?.dispose(); // free the old texture when swapping tapes
    mesh.material.map = texture;
    mesh.material.color.set(0xffffff); // the texture already has the paper colour
    mesh.material.needsUpdate = true;
  }
}

// Bounding-box helper: how tall the model is, so it can sit on a surface.
export function heightOf(object) {
  return new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3()).y;
}
