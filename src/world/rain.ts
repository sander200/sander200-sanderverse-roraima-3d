import * as THREE from 'three';

const _zero = new THREE.Vector3();

/** Lluvia de selva alrededor de la cámara (temporada de lluvias: junio–noviembre), con inclinación por viento. */
export class Rain {
  mesh: THREE.LineSegments;
  private pos: Float32Array;
  intensity = 0;

  constructor(private N = 2200) {
    this.pos = new Float32Array(this.N * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ color: 0xc5daf0, transparent: true, opacity: 0.0, depthWrite: false }),
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.N; i++) this.reset(i, _zero, true, 0.12, 0.08);
  }

  private reset(i: number, c: THREE.Vector3, anyY = false, windX = 0.12, windZ = 0.08) {
    const x = c.x + (Math.random() - 0.5) * 64;
    const z = c.z + (Math.random() - 0.5) * 64;
    const y = c.y + (anyY ? Math.random() * 42 - 10 : 30 + Math.random() * 6);
    const len = 0.72 + Math.random() * 0.45;
    this.pos.set([x, y, z, x + windX * len, y - len, z + windZ * len], i * 6);
  }

  setTint(color: THREE.Color) {
    (this.mesh.material as THREE.LineBasicMaterial).color.copy(color);
  }

  update(dt: number, center: THREE.Vector3, windX = 0.15, windZ = 0.1) {
    const mat = this.mesh.material as THREE.LineBasicMaterial;
    mat.opacity = 0.52 * this.intensity;
    this.mesh.visible = this.intensity > 0.01;
    if (!this.mesh.visible) return;
    const fallSpeed = (26 + 10 * this.intensity) * dt;
    const dx = windX * 4.5 * dt;
    const dz = windZ * 4.5 * dt;
    for (let i = 0; i < this.N; i++) {
      const k = i * 6;
      this.pos[k] += dx;
      this.pos[k + 1] -= fallSpeed;
      this.pos[k + 2] += dz;
      this.pos[k + 3] += dx;
      this.pos[k + 4] -= fallSpeed;
      this.pos[k + 5] += dz;
      if (
        this.pos[k + 1] < center.y - 12 ||
        Math.abs(this.pos[k] - center.x) > 34 ||
        Math.abs(this.pos[k + 2] - center.z) > 34
      ) {
        this.reset(i, center, false, windX, windZ);
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
