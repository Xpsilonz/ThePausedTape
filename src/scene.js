// The 3D "engine" setup: renderer, scene, camera, resize and render loop.
// Units are meters (the same as Blender and GLB files), so a cassette is about 0.1 wide.
import * as THREE from 'three';

export function createStage(container) {
  // Renderer: draws the 3D world into a <canvas> on the page.
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // sharp, but capped for speed
  renderer.toneMapping = THREE.ACESFilmicToneMapping;           // film-like contrast
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // filtered shadows; edge blur is set per light (shadow.radius)
  container.appendChild(renderer.domElement);

  // Scene: the container for everything in the 3D world.
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050403);

  // Camera: our viewpoint. 40° field of view, sitting at the table looking down at it.
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 50);
  camera.position.set(0, 1.05, 0.45);
  camera.lookAt(0, 0.76, 0);

  // Keep the canvas and the camera's aspect ratio matched to the window.
  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Render loop: redraw every frame. Other code can register per-frame updates.
  const updaters = [];
  const timer = new THREE.Timer();
  timer.connect(document); // pauses time while the tab is hidden, so nothing jumps when you come back
  renderer.setAnimationLoop((timestamp) => {
    timer.update(timestamp);
    const dt = timer.getDelta(); // seconds since the last frame
    for (const fn of updaters) fn(dt);
    renderer.render(scene, camera);
  });

  return {
    renderer,
    scene,
    camera,
    onUpdate: (fn) => updaters.push(fn),
  };
}
