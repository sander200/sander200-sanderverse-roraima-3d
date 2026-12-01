import * as THREE from 'three';
import { SanderModel } from './player/sander';

const params = new URLSearchParams(location.search);
const view = params.get('view') || 'front';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(780, 1040);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2f0);
const camera = new THREE.PerspectiveCamera(26, 780 / 1040, 0.05, 40);

scene.add(new THREE.HemisphereLight(0xfff6ef, 0xc9beb4, 1.05));
const key = new THREE.DirectionalLight(0xfff8f3, 2.35);
key.position.set(1.6, 4.2, 2.8);
key.castShadow = true;
scene.add(key);
const fill = new THREE.DirectionalLight(0xd5def2, 0.75);
fill.position.set(-2.6, 2.2, 1.6);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffd8c0, 0.55);
rim.position.set(0.2, 2.4, -2.6);
scene.add(rim);

const ground = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ color: 0xe7e2dc, roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const sander = new SanderModel();
scene.add(sander.root);

sander.ready.then(() => {
  sander.debugClip = 'idle';
  sander.debugTime = 0.05;
  const pose = { speed: 0, onGround: true, vy: 0, falling: false, climbing: false, swimming: false, wading: false, sitting: false, yaw: 0, groundY: 0, action: '' as const };
  sander.drive(1 / 60, pose);
  const box = new THREE.Box3().setFromObject(sander.root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const dist = (size.y * 0.62) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const yaw = view === 'side' ? Math.PI / 2 : view === 'threeq' ? 0.7 : 0;
  camera.position.set(center.x + Math.sin(yaw) * dist, center.y + size.y * 0.02, center.z + Math.cos(yaw) * dist);
  camera.lookAt(center.x, center.y + size.y * 0.02, center.z);
  renderer.render(scene, camera);
  (window as unknown as { __portrait: boolean }).__portrait = true;
});
