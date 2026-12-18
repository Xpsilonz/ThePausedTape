// Tiny animation helper. A "tween" smoothly moves a value from A to B over time.
// Call updateTweens(dt) once per frame; tween() returns a Promise you can await.
const active = new Set();

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// onStep(k) is called every frame with k going 0 → 1 (eased).
export function tween(seconds, onStep, ease = easeInOut) {
  return new Promise((resolve) => {
    active.add({ t: 0, seconds, onStep, ease, resolve });
  });
}

export function updateTweens(dt) {
  for (const a of active) {
    a.t = Math.min(a.t + dt / a.seconds, 1);
    a.onStep(a.ease(a.t));
    if (a.t >= 1) {
      active.delete(a);
      a.resolve();
    }
  }
}

// Smoothly move + turn an object to a new pose (in its parent's space).
// lift > 0 makes it arc upwards on the way, like being carried by hand.
export function flyTo(object, toPos, toQuat = object.quaternion, { seconds = 0.9, lift = 0.06 } = {}) {
  const fromPos = object.position.clone();
  const fromQuat = object.quaternion.clone();
  const endPos = toPos.clone();
  const endQuat = toQuat.clone();
  return tween(seconds, (k) => {
    object.position.lerpVectors(fromPos, endPos, k);
    object.position.y += lift * Math.sin(Math.PI * k);
    // "slerp" = smooth blend between two rotations
    object.quaternion.slerpQuaternions(fromQuat, endQuat, k);
  });
}
