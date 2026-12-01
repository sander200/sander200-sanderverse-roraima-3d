import * as THREE from 'three';

/** Bandada de guacamayas (siluetas) que cruzan el cielo de la laguna. */
export function buildBirds(count = 14, center = new THREE.Vector3(0, 60, 250)) {
  const geo = new THREE.BufferGeometry();
  // ala izquierda, cuerpo, ala derecha (2 triángulos)
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, 0, 0.5, 0, 0, -0.3, 1, 0, 0, 0, 0, -0.3, 0, 0, 0.5], 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: 0x8b1e1e, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const seeds = Array.from({ length: count }, (_, i) => ({ off: new THREE.Vector3((i % 5) * 3 - 6, Math.floor(i / 5) * 2, Math.floor(i / 5) * 3), ph: i * 0.7 }));
  const d = new THREE.Object3D();
  const update = (t: number) => {
    const a = t * 0.06;
    const lead = new THREE.Vector3(center.x + Math.cos(a) * 220, center.y + Math.sin(t * 0.13) * 8, center.z + Math.sin(a) * 160);
    const dir = new THREE.Vector3(-Math.sin(a) * 220, 0, Math.cos(a) * 160).normalize();
    seeds.forEach((s, i) => {
      d.position.copy(lead).add(s.off);
      d.lookAt(d.position.clone().add(dir));
      const flap = Math.sin(t * 9 + s.ph) * 0.6;
      d.scale.set(1.6, 1.6 + flap, 1.6);
      d.rotateZ(flap * 0.3);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.frustumCulled = false;
  update(0);
  return { mesh, update };
}
