// Entry point. For now it only checks that Three.js is installed.
// The 3D scene comes in a later step.
import * as THREE from 'three';

const app = document.getElementById('app');
app.textContent = `Three.js r${THREE.REVISION} loaded ✔`;
console.log('Three.js revision:', THREE.REVISION);
