// Entry point.
import { createStage } from './scene.js';
import { buildRoom } from './room.js';
import { addLighting } from './lighting.js';

const stage = createStage(document.getElementById('app'));
const { cassette } = buildRoom(stage.scene);
addLighting(stage.scene, cassette);

// Spin the placeholder slowly to show the render loop is running.
stage.onUpdate((dt) => {
  cassette.rotation.y += dt * 0.5;
});
