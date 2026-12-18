// Placeholder room: floor, back wall, a table and a cassette-sized box.
// Simple shapes for now; they can be swapped for GLB models later.
import * as THREE from 'three';

export function buildRoom(scene) {
  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2; // planes start upright; lay it flat
  floor.receiveShadow = true;
  scene.add(floor);

  // Back wall
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 3),
    new THREE.MeshStandardMaterial({ color: 0x221d18, roughness: 1 })
  );
  wall.position.set(0, 1.5, -1);
  wall.receiveShadow = true;
  scene.add(wall);

  // Table: a top and four legs, all in one group so it moves as a unit
  const table = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.6 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.7), wood);
  top.position.y = 0.73;
  top.castShadow = top.receiveShadow = true;
  table.add(top);
  for (const [x, z] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.71, 0.05), wood);
    leg.position.set(x, 0.355, z);
    leg.castShadow = true;
    table.add(leg);
  }
  scene.add(table);

  // Placeholder cassette: a real cassette is about 10 × 6.3 × 1.2 cm
  const cassette = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.012, 0.063),
    new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.5 })
  );
  cassette.position.set(0, 0.75 + 0.006, 0); // resting on the tabletop
  cassette.castShadow = true;
  scene.add(cassette);

  return { cassette };
}
