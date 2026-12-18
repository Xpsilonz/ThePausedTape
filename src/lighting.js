// Mood lighting: a dark room lit mainly by one warm desk lamp.
// All the light settings live here so they can be tuned in one place.
import * as THREE from 'three';

export function addLighting(scene, target) {
  // 1. Fill light: barely-there, slightly cool, so the shadows aren't pure black.
  //    A HemisphereLight lights from above (sky colour) and below (ground colour).
  const fill = new THREE.HemisphereLight(0x8899bb, 0x1a120a, 0.12);
  scene.add(fill);

  // 2. Desk lamp: the main warm light. A SpotLight is a cone of light, like a real lamp.
  const lampPos = new THREE.Vector3(0.28, 1.2, -0.12);
  const lamp = new THREE.SpotLight(0xffc98a, 6);
  lamp.position.copy(lampPos);
  lamp.angle = 0.55;      // cone width, in radians (about 31°)
  lamp.penumbra = 0.7;    // how soft the cone's edge is (0 = hard, 1 = very soft)
  lamp.decay = 2;         // light fades with distance, like real light
  lamp.target = target;   // point the lamp at the cassette
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048); // shadow sharpness (bigger = crisper, slower)
  lamp.shadow.camera.near = 0.1;
  lamp.shadow.camera.far = 3;
  lamp.shadow.bias = -0.0005;          // removes stripy "shadow acne" artifacts
  lamp.shadow.normalBias = 0.01;
  lamp.shadow.radius = 4;              // blur shadow edges
  scene.add(lamp);

  // 3. Rim light: a faint cool light from behind that outlines edges, for a cinematic look.
  const rim = new THREE.DirectionalLight(0x6f86b0, 0.35);
  rim.position.set(-1, 1.4, -1.2);
  scene.add(rim);

  // Placeholder lamp: shade + glowing bulb, so the light has a visible source.
  const lampModel = new THREE.Group();
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.08, 24, 1, true), // open-ended cone
    new THREE.MeshStandardMaterial({ color: 0x2b2620, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })
  );
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe0b0 }) // "Basic" ignores lighting: always glows
  );
  bulb.position.y = -0.02;
  lampModel.add(shade, bulb);
  lampModel.position.copy(lampPos);
  lampModel.lookAt(target.position);
  lampModel.rotateX(-Math.PI / 2); // aim the cone's open end at the target
  scene.add(lampModel);

  return { fill, lamp, rim };
}
