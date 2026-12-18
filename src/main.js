// Entry point.
import * as THREE from 'three';
import { createStage } from './scene.js';
import { buildRoom } from './room.js';

const stage = createStage(document.getElementById('app'));
const { cassette } = buildRoom(stage.scene);

// Temporary lighting so the room is visible; step 5 replaces this with the real mood lighting.
stage.scene.add(new THREE.AmbientLight(0xffffff, 0.15));
const lamp = new THREE.DirectionalLight(0xffe2b8, 1.5);
lamp.position.set(0.5, 2, 0.8);
lamp.castShadow = true;
stage.scene.add(lamp);

// Spin the placeholder slowly to show the render loop is running.
stage.onUpdate((dt) => {
  cassette.rotation.y += dt * 0.5;
});
