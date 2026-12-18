// Clicking 3D objects.
// "Raycasting" = shooting an invisible line from the camera through the mouse pointer
// and asking which objects it passes through. The first one it hits is what you clicked.
import * as THREE from 'three';

export function createClicker(camera, canvas) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const targets = new Map(); // object → { onClick, enabled() }

  function findTarget(event) {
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
    canvas.style.cursor = findTarget(e) ? 'pointer' : '';
  });
  canvas.addEventListener('click', (e) => findTarget(e)?.onClick());

  return {
    // enabled: optional function; when it returns false the object ignores clicks.
    add(object, onClick, enabled = () => true) {
      targets.set(object, { onClick, enabled });
    },
  };
}
