import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const scene = new THREE.Scene();

// Add a test cube
// ====================================================================================
// const geometry = new THREE.BoxGeometry(1,1,1)
// const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 })
// const mesh = new THREE.Mesh(geometry, material)
// scene.add(mesh)

// Camera
// ====================================================================================
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.z = 15;
camera.position.y = 5;
camera.position.x = 0;


// Renderer
// ====================================================================================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const loader = new GLTFLoader();
loader.load('./src/assets/scene.glb', (gltf) => {
  scene.add(gltf.scene);
}, undefined, (error) => {
  console.error('Model failed to load:', error);
}
);

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();
