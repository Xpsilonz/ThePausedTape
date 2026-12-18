// The cassette player (deck): loads the model and runs its logic.
// Model parts are named in blender/player_placeholder.blend.
//
// The deck is a small "state machine": it is always in exactly one mode
// (stopped / play / fastForward / rewind), and each key press moves it to another mode.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeKeyCap, makeCounter } from './labelTexture.js';
import { spinReels } from './cassette.js';
import { tween } from './tween.js';

const MODEL_URL = '/models/player.glb';
const KEYS = ['Rec', 'Play', 'Rewind', 'FastForward', 'StopEject', 'Pause'];
const SPEED = { stopped: 0, play: 1, fastForward: 8, rewind: -8 }; // tape seconds per real second
const REEL_SPIN = 3;       // reel radians per second at normal play speed
const KEY_TRAVEL = 0.0035; // how far a key sinks when pressed (metres)
const DOOR_OPEN = -1.2;    // door hinge angle when open (radians, about 70°)

export async function loadPlayer({ ui, anisotropy = 1 }) {
  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  const root = gltf.scene.getObjectByName('Player');
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  const part = (name) => root.getObjectByName(name);

  // Keys: give each its own copy of the material, with its icon drawn on top.
  const keys = {};
  for (const name of KEYS) {
    const mesh = part(`Btn_${name}`);
    mesh.material = mesh.material.clone();
    mesh.material.map = makeKeyCap(name, ui.keys[name]);
    mesh.material.map.anisotropy = anisotropy;
    mesh.material.color.set(0xffffff);
    keys[name] = { mesh, restY: mesh.position.y, down: false, bump: 0 };
  }
  const resetBtn = part('Btn_CounterReset');
  keys.CounterReset = { mesh: resetBtn, restY: resetBtn.position.y, down: false, bump: 0 };

  const counter = makeCounter();
  part('CounterFace').material.map = counter.texture;
  part('CounterFace').material.color.set(0xffffff);

  const led = part('LED').material;
  led.emissive.set(0xff2a10); // red glow colour; brightness is switched in update()
  const door = part('Door');
  const slot = part('Anchor_CassetteSlot');

  // ---------- Deck state ----------
  const deck = {
    root,
    keys,
    mode: 'stopped',
    paused: false,
    tape: null,      // { cassette, data, side } while a tape is inside
    busy: false,     // true during insert/eject animations
    position: 0,     // seconds into the current side
    counterZero: 0,  // where the counter was last reset
    onMessage: () => {}, // set by main.js to show a notice
  };

  // Is the tape actually moving right now?
  deck.speed = () => (deck.mode === 'play' && deck.paused ? 0 : SPEED[deck.mode]);

  function stop() {
    deck.mode = 'stopped';
    deck.paused = false;
  }

  deck.press = (name) => {
    if (deck.busy) return;
    const key = keys[name];
    key.bump = 1; // quick press-and-release animation, even for keys that don't latch

    switch (name) {
      case 'Play':
      case 'FastForward':
      case 'Rewind':
        if (!deck.tape) return deck.onMessage(ui.messages.noTape);
        deck.mode = name === 'Play' ? 'play' : name === 'FastForward' ? 'fastForward' : 'rewind';
        if (name !== 'Play') deck.paused = false;
        break;
      case 'Pause':
        // Like a real deck: Pause latches on and off, but only holds the tape during play.
        deck.paused = !deck.paused;
        break;
      case 'StopEject':
        // First press stops; pressing again while stopped opens the door and ejects.
        if (deck.mode !== 'stopped') stop();
        else if (deck.tape) eject();
        break;
      case 'Rec':
        deck.onMessage(ui.messages.recLocked); // reserved for a later story moment
        break;
      case 'CounterReset':
        deck.counterZero = deck.position;
        break;
    }
  };

  // ---------- Insert / eject animations ----------
  const openDoor = (open) =>
    tween(0.35, (k) => { door.rotation.x = open ? DOOR_OPEN * k : DOOR_OPEN * (1 - k); });

  // Moves an object in world space from its current position to `to`, lifting over the top.
  function flyTo(object, to, lift = 0.06) {
    const from = object.position.clone();
    return tween(0.9, (k) => {
      object.position.lerpVectors(from, to, k);
      object.position.y += lift * Math.sin(Math.PI * k); // arc up and over
    });
  }

  deck.insert = async (cassette, data, side = 'A') => {
    if (deck.busy || deck.tape) return;
    deck.busy = true;
    deck.restPosition = cassette.root.position.clone(); // where to put it back on eject
    await openDoor(true);
    await flyTo(cassette.root, slot.getWorldPosition(new THREE.Vector3()));
    slot.attach(cassette.root); // now it moves with the player
    await openDoor(false);
    deck.tape = { cassette, data, side };
    deck.position = 0;
    deck.counterZero = 0;
    deck.busy = false;
  };

  async function eject() {
    deck.busy = true;
    const { cassette } = deck.tape;
    stop();
    await openDoor(true);
    root.parent.attach(cassette.root); // back to the room
    await flyTo(cassette.root, deck.restPosition);
    await openDoor(false);
    deck.tape = null;
    deck.busy = false;
  }

  // ---------- Every frame ----------
  deck.update = (dt) => {
    if (deck.tape) {
      const length = deck.tape.data.sides[deck.tape.side].length;
      const speed = deck.speed();
      if (speed !== 0) {
        deck.position = THREE.MathUtils.clamp(deck.position + speed * dt, 0, length);
        // Auto-stop at either end of the tape, like a real deck.
        if ((speed > 0 && deck.position >= length) || (speed < 0 && deck.position <= 0)) stop();
      }
      spinReels(deck.tape.cassette, dt, deck.speed() * REEL_SPIN);
    }

    // Counter: whole seconds since last reset, wrapping like a real 000–999 counter.
    const count = Math.floor(deck.position - deck.counterZero);
    counter.set(((count % 1000) + 1000) % 1000);

    // Keys that latch down while their mode is active.
    const latched = {
      Play: deck.mode === 'play',
      FastForward: deck.mode === 'fastForward',
      Rewind: deck.mode === 'rewind',
      Pause: deck.paused,
    };
    for (const [name, key] of Object.entries(keys)) {
      key.bump = Math.max(0, key.bump - dt * 8);
      const depth = latched[name] ? 1 : key.bump;
      const targetY = key.restY - KEY_TRAVEL * depth;
      key.mesh.position.y += (targetY - key.mesh.position.y) * Math.min(1, dt * 30);
    }

    // LED glows while the tape is moving.
    led.emissiveIntensity = deck.speed() !== 0 ? 3 : 0;
  };

  // Which hidden message (if any) should show right now?
  deck.hiddenMessage = () => {
    if (!deck.tape) return null;
    const list = deck.tape.data.sides[deck.tape.side].hidden ?? [];
    const hit = list.find((h) =>
      h.mode === deck.mode && deck.speed() !== 0 && deck.position >= h.from && deck.position <= h.to);
    return hit?.text ?? null;
  };

  return deck;
}
