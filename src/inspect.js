// Inspection: pick the cassette up, turn it in your hands, flip it, then put it down
// or put it into the player.
//
// How it works: a "holder" is an invisible point attached to the camera, a little in
// front of it. Picking up = moving the cassette onto the holder, so it stays in front
// of your eyes. Dragging rotates it around the holder's axes (= screen axes).
import * as THREE from 'three';
import { tween, flyTo } from './tween.js';
import { sideQuaternion, sideFacing } from './cassette.js';

const HOLD_DISTANCE = 0.19; // metres in front of the camera
const DRAG_SPEED = 0.01;    // radians per pixel dragged
const DIM = 0.65;           // how dark the room gets behind the held cassette (0–1)

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
// Held with Side A facing you, label upright: tilt the flat cassette 90° towards the camera.
const HOLD_A = new THREE.Quaternion().setFromAxisAngle(X_AXIS, Math.PI / 2);

export function createInspector({ scene, camera, canvas, cassette, deck, tape, tableSpot, clicker, panel }) {
  scene.add(camera); // the camera must be in the scene for things attached to it to show

  const holder = new THREE.Object3D();
  holder.position.set(0, 0, -HOLD_DISTANCE); // cameras look down their own -Z axis
  camera.add(holder);

  // A dark see-through sheet behind the held cassette, to dim the room.
  const dimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false })
  );
  dimmer.position.z = -HOLD_DISTANCE - 0.12;
  dimmer.visible = false;
  camera.add(dimmer);

  // A soft light near your face so the held cassette isn't in shadow.
  const handLight = new THREE.PointLight(0xffe2c0, 0, 0.8, 2);
  handLight.position.set(0.06, 0.07, 0);
  camera.add(handLight);

  const inspector = { state: 'idle' }; // 'idle' | 'held' | 'busy'

  function fade(on) {
    dimmer.visible = true;
    return tween(0.4, (k) => {
      const t = on ? k : 1 - k;
      dimmer.material.opacity = DIM * t;
      handLight.intensity = 0.8 * t;
    }).then(() => { dimmer.visible = on; });
  }

  // Which side is facing the camera right now?
  function sideTowardsCamera() {
    const toCamera = camera.getWorldPosition(new THREE.Vector3())
      .sub(cassette.root.getWorldPosition(new THREE.Vector3()))
      .normalize();
    return sideFacing(cassette, toCamera);
  }

  inspector.pickUp = async () => {
    if (inspector.state !== 'idle' || deck.tape || deck.busy) return;
    inspector.state = 'busy';
    clicker.setEnabled(false);
    const upSide = sideFacing(cassette, Y_AXIS); // keep whatever side was face-up facing you
    holder.attach(cassette.root); // keeps its world position; we then animate it to the holder
    const holdQuat = HOLD_A.clone().multiply(sideQuaternion(upSide));
    await Promise.all([
      flyTo(cassette.root, new THREE.Vector3(), holdQuat, { seconds: 0.7, lift: 0 }),
      fade(true),
    ]);
    inspector.state = 'held';
    canvas.style.cursor = 'grab';
    panel.show();
  };

  inspector.flip = async () => {
    if (inspector.state !== 'held') return;
    inspector.state = 'busy';
    const start = cassette.root.quaternion.clone();
    const turn = new THREE.Quaternion();
    await tween(0.5, (k) => {
      turn.setFromAxisAngle(Y_AXIS, Math.PI * k); // turn like a page, around the screen's up axis
      cassette.root.quaternion.copy(turn).multiply(start);
    });
    inspector.state = 'held';
  };

  // Put it back on the table; the side facing you ends up facing up.
  inspector.putDown = async () => {
    if (inspector.state !== 'held') return;
    inspector.state = 'busy';
    panel.hide();
    canvas.style.cursor = '';
    const side = sideTowardsCamera();
    scene.attach(cassette.root);
    await Promise.all([
      flyTo(cassette.root, tableSpot, sideQuaternion(side), { seconds: 0.7, lift: 0.02 }),
      fade(false),
    ]);
    inspector.state = 'idle';
    clicker.setEnabled(true);
  };

  // Put it into the player with the side facing you facing up.
  inspector.insert = async () => {
    if (inspector.state !== 'held') return;
    inspector.state = 'busy';
    panel.hide();
    canvas.style.cursor = '';
    const side = sideTowardsCamera();
    fade(false);
    await deck.insert(cassette, tape, side);
    inspector.state = 'idle';
    clicker.setEnabled(true);
  };

  // ---------- Drag to rotate ----------
  let dragging = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (inspector.state !== 'held') return;
    dragging = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId); // keep getting moves even outside the canvas
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || inspector.state !== 'held') return;
    const dx = e.clientX - dragging.x;
    const dy = e.clientY - dragging.y;
    dragging = { x: e.clientX, y: e.clientY };
    // Rotate around the screen's axes, so it turns the way your hand moves.
    const q = cassette.root.quaternion;
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, dx * DRAG_SPEED));
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, dy * DRAG_SPEED));
  });
  const endDrag = () => {
    dragging = null;
    if (inspector.state === 'held') canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // ---------- Keyboard ----------
  window.addEventListener('keydown', (e) => {
    if (e.key === 'f' || e.key === 'F') inspector.flip();
    if (e.key === 'Escape') inspector.putDown();
  });

  panel.onFlip = inspector.flip;
  panel.onInsert = inspector.insert;
  panel.onPutDown = inspector.putDown;

  return inspector;
}
