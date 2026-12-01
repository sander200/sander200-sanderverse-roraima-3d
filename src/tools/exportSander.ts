// Genera public/models/sander.glb (ejecutar: node ../tools/export-sander.mjs con el servidor dev activo)
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildSanderRig, buildSanderClips } from '../player/sanderRig';

const root = buildSanderRig();
const clips = buildSanderClips();
const scene = new THREE.Scene(); scene.add(root);
new GLTFExporter().parse(scene, (res) => {
  const buf = res as ArrayBuffer;
  let bin = ''; const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
  (window as any).__glb = btoa(bin);
}, (err) => { (window as any).__glbErr = String(err); }, { binary: true, animations: clips, onlyVisible: false });
