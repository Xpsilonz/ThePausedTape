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
