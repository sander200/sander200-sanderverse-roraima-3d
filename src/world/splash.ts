import * as THREE from 'three';
import { WATER_Y } from './layout';

/** Salpicaduras al caminar por agua poco profunda (pool de partículas). */
export function makeSplash(scene: THREE.Scene, n = 80) {
  const pos = new Float32Array(n * 3).fill(-9999), vel = new Float32Array(n * 3), life = new Float32Array(n);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8f6ff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  let next = 0, last = 0;
  return {
    emit(p: THREE.Vector3, t: number) {
      if (t - last < 0.06) return; last = t;
      for (let k = 0; k < 4; k++) {
        const i = next++ % n, a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.2;
        pos.set([p.x + Math.cos(a) * 0.2, WATER_Y + 0.02, p.z + Math.sin(a) * 0.2], i * 3);
        vel.set([Math.cos(a) * s, 1.6 + Math.random() * 1.6, Math.sin(a) * s], i * 3); life[i] = 0.6;
      }
    },
    update(dt: number) {
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt; vel[i * 3 + 1] -= 9.8 * dt;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (life[i] <= 0 || pos[i * 3 + 1] < WATER_Y - 0.05) { life[i] = 0; pos[i * 3 + 1] = -9999; }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
