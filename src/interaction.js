// Clicking 3D objects.
// "Raycasting" = shooting an invisible line from the camera through the mouse pointer
// and asking which objects it passes through. The first one it hits is what you clicked.
import * as THREE from 'three';

export function createClicker(camera, canvas) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const targets = new Map(); // object → { onClick, enabled() }

  let enabled = true;

  function findTarget(event) {
    if (!enabled) return null;
    // Pointer position in "normalized device coordinates": -1..1 across the canvas.
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects([...targets.keys()], true);
    for (const hit of hits) {
      // The hit may be a child mesh: walk up until we reach a registered object.
      for (let obj = hit.object; obj; obj = obj.parent) {
        const target = targets.get(obj);
        if (target) return target.enabled() ? target : null;
      }
    }
    return null;
  }

  canvas.addEventListener('pointermove', (e) => {
    if (!enabled) return; // someone else (e.g. inspection) owns the cursor right now
    canvas.style.cursor = findTarget(e) ? 'pointer' : '';
  });
  canvas.addEventListener('click', (e) => findTarget(e)?.onClick());

  return {
    // Turn all clicking off, e.g. while holding something up close.
    setEnabled(on) { enabled = on; if (!on) canvas.style.cursor = ''; },
    // enabled: optional function; when it returns false the object ignores clicks.
    add(object, onClick, enabled = () => true) {
      targets.set(object, { onClick, enabled });
    },
  };
}
