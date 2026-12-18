// The cassette player (deck): loads the model and runs its logic.
// Model parts are named in blender/player_placeholder.blend.
//
// The deck is a small "state machine": it is always in exactly one mode
// (stopped / play / fastForward / rewind), and each key press moves it to another mode.
//
// Segments: a tape side is split into recordings with blank tape between them
// (see "segments" in the tape JSON). Like the music-search feature on 90s decks:
//  - Play stops by itself at the end of a segment (auto-pause).
//  - Fast forward winds to the start of the next segment, then plays it.
//  - Rewind winds back to the start of this segment (or the one before), then plays it.
//  - A segment with "rewind": false can't be rewound while you're in it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeKeyCap, makeCounter } from './labelTexture.js';
import { spinReels, sideQuaternion } from './cassette.js';
import { tween, flyTo } from './tween.js';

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
    target: null,    // while winding: { at: seconds to stop at, thenPlay: true/false }
    onMessage: () => {}, // set by main.js to show a notice
    onKey: () => {},     // set by main.js, e.g. to play a click sound
    audioTime: () => null, // set by main.js: where the audio is, while it plays
  };

  // ---------- Segments ----------
  const side = () => deck.tape.data.sides[deck.tape.side];
  const segments = () => side().segments ?? [{ start: 0, end: side().length, rewind: true }];
  // The segment you're in, or the last one you passed if you're in the blank gap after it.
  function currentSegment() {
    const segs = segments();
    let current = segs[0];
    for (const seg of segs) if (deck.position >= seg.start - 0.01) current = seg;
    return current;
  }

  // Is the tape actually moving right now?
  deck.speed = () => (deck.mode === 'play' && deck.paused ? 0 : SPEED[deck.mode]);

  function stop() {
    deck.mode = 'stopped';
    deck.paused = false;
    deck.target = null;
  }

  function play() {
    const seg = currentSegment();
    if (deck.position >= seg.end - 0.05) {
      // At the end of a segment (or in blank tape): there's nothing to play here.
      const isLast = seg === segments().at(-1);
      return deck.onMessage(isLast ? ui.messages.endOfSide : ui.messages.pressFastForward);
    }
    deck.mode = 'play';
    deck.target = null;
  }

  function fastForward() {
    const next = segments().find((seg) => seg.start > deck.position + 0.01);
    deck.target = next ? { at: next.start, thenPlay: true } : { at: side().length, thenPlay: false };
    deck.mode = 'fastForward';
    deck.paused = false;
  }

  function rewind() {
    if (currentSegment().rewind === false) return deck.onMessage(ui.messages.rewindLocked);
    // Back to the start of this segment; if we're already right at it, the one before.
    const earlier = segments().filter((seg) => seg.start < deck.position - 1);
    const seg = earlier.at(-1);
    deck.target = seg ? { at: seg.start, thenPlay: true } : { at: 0, thenPlay: false };
    deck.mode = 'rewind';
    deck.paused = false;
  }

  deck.press = (name) => {
    if (deck.busy) return;
    const key = keys[name];
    key.bump = 1; // quick press-and-release animation, even for keys that don't latch
    deck.onKey(name);

    switch (name) {
      case 'Play':
      case 'FastForward':
      case 'Rewind':
        if (!deck.tape) return deck.onMessage(ui.messages.noTape);
        if (name === 'Play') play();
        else if (name === 'FastForward') fastForward();
        else rewind();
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

  // Insert from wherever the cassette is now (the table or your hand), with `side` facing up.
  deck.insert = async (cassette, data, side = 'A') => {
    if (deck.busy || deck.tape) return;
    deck.busy = true;
    root.parent.attach(cassette.root); // work in room space during the move
    await openDoor(true);
    const slotPos = slot.getWorldPosition(new THREE.Vector3());
    const slotQuat = slot.getWorldQuaternion(new THREE.Quaternion()).multiply(sideQuaternion(side));
    await flyTo(cassette.root, slotPos, slotQuat);
    slot.attach(cassette.root); // now it moves with the player
    await openDoor(false);
    deck.tape = { cassette, data, side };
    deck.position = 0;
    deck.target = null;
    deck.counterZero = 0;
    deck.busy = false;
  };

  // Eject back onto the table, keeping the same side up. main.js sets deck.tableSpot.
  async function eject() {
    deck.busy = true;
    const { cassette } = deck.tape;
    stop();
    await openDoor(true);
    root.parent.attach(cassette.root); // back to the room
    await flyTo(cassette.root, deck.tableSpot);
    await openDoor(false);
    deck.tape = null;
    deck.busy = false;
  }

  // ---------- Every frame ----------
  deck.update = (dt) => {
    if (deck.tape) {
      const speed = deck.speed();
      const audioTime = deck.audioTime();
      if (deck.mode === 'play' && speed !== 0) {
        // Playing: follow the audio's own clock when it's running, so subtitles match the sound.
        deck.position = audioTime ?? deck.position + speed * dt;
        const seg = currentSegment();
        if (deck.position >= seg.end) {
          deck.position = seg.end;
          stop(); // auto-pause at the end of the segment
        }
      } else if (deck.target) {
        // Winding towards a segment start (or an end of the tape).
        deck.position += speed * dt;
        const arrived = speed > 0 ? deck.position >= deck.target.at : deck.position <= deck.target.at;
        if (arrived) {
          deck.position = deck.target.at;
          const thenPlay = deck.target.thenPlay;
          stop();
          if (thenPlay) deck.mode = 'play';
        }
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
