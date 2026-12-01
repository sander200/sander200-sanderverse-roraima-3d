import * as THREE from 'three';
import { heightAt } from '../world/terrain';

/**
 * Enigma "Las Piedras de Mawari": un rayo de sol sale de la Piedra del Sol.
 * Cada prisma de cuarzo gira en pasos de 45°. Hay que encadenar Sol → P1 → P2 → P3 → Altar.
 */
export class CrystalPuzzle {
  group = new THREE.Group();
  source: THREE.Vector3;
  altar: THREE.Vector3;
  crystals: { pos: THREE.Vector3; step: number; mesh: THREE.Mesh; base: THREE.Mesh }[] = [];
  solved = false;
  lit = 1;
  private beams: THREE.Mesh[] = [];
  private beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  private altarMesh: THREE.Mesh;
  onSolved: () => void = () => {};
  private initial: number[] = [];
  private solution: number[] = [];

  /** vuelve al estado inicial (nueva partida) */
  reset() {
    this.solved = false;
    this.crystals.forEach((c, i) => (c.step = this.initial[i]));
    (this.altarMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
    this.refresh();
  }
  /** deja el enigma resuelto sin disparar la escena (al cargar una partida) */
  restoreSolved() {
    const cb = this.onSolved; this.onSolved = () => {};
    this.crystals.forEach((c, i) => (c.step = this.solution[i]));
    this.refresh();
    this.onSolved = cb;
  }

  constructor(cx: number, cz: number) {
    const y = (x: number, z: number) => heightAt(x, z) + 1.2;
    const P = (dx: number, dz: number) => new THREE.Vector3(cx + dx, y(cx + dx, cz + dz), cz + dz);
    this.source = P(-9, 7);
    const cpos = [P(-2, 8), P(4, 2), P(-4, 2)];
    this.altar = P(-4, -8); // direcciones exactas múltiplos de 45°
    const rock = new THREE.MeshStandardMaterial({ color: 0x8a5a44, flatShading: true, roughness: 1 });
    const sunStone = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 1.4, 7), new THREE.MeshStandardMaterial({ color: 0xc9a227, emissive: 0x6b4c00, flatShading: true }));
    sunStone.position.copy(this.source).y -= 0.5;
    this.group.add(sunStone);
    const sunGlyph = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    sunGlyph.position.copy(this.source).y += 0.4; sunGlyph.rotation.x = Math.PI / 2;
    this.group.add(sunGlyph);
    // pasos iniciales distintos a la solución
    const solution = cpos.map((p, i) => {
      const next = i < 2 ? cpos[i + 1] : this.altar;
      const a = Math.atan2(next.x - p.x, next.z - p.z);
      return ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
    });
    cpos.forEach((p, i) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.9, 6), rock);
      base.position.copy(p).y -= 0.8;
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xf3c6d6, emissive: 0x3a1020, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9, flatShading: true }));
      mesh.scale.set(0.7, 1.4, 0.7);
      mesh.position.copy(p);
      // marca de dirección (cara tallada)
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      notch.position.set(0, 0, 0.55); mesh.add(notch);
      this.group.add(base, mesh);
      const step = (solution[i] + 3 + i) % 8;
      this.crystals.push({ pos: p, step, mesh, base });
      this.initial.push(step); this.solution.push(solution[i]);
    });
    this.altarMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 1.4), new THREE.MeshStandardMaterial({ color: 0x5b3d2e, emissive: 0x000000, flatShading: true }));
    this.altarMesh.position.copy(this.altar).y -= 0.7;
    this.group.add(this.altarMesh);
    this.refresh();
  }

  rotate(i: number) {
    if (this.solved) return;
    this.crystals[i].step = (this.crystals[i].step + 1) % 8;
    this.refresh();
  }

  private beam(a: THREE.Vector3, b: THREE.Vector3) {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 6, 1, true), this.beamMat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.group.add(m); this.beams.push(m);
  }

  refresh() {
    for (const b of this.beams) { this.group.remove(b); b.geometry.dispose(); }
    this.beams = [];
    for (const c of this.crystals) c.mesh.rotation.y = c.step * (Math.PI / 4);
    // el sol siempre ilumina el primer prisma
    let from = this.source.clone();
    this.beam(from, this.crystals[0].pos);
    let lit = 1;
    for (let i = 0; i < 3; i++) {
      const c = this.crystals[i];
      const ang = c.step * (Math.PI / 4);
      const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const target = i < 2 ? this.crystals[i + 1].pos : this.altar;
      const to = target.clone().sub(c.pos);
      const aligned = Math.abs(Math.atan2(to.x, to.z) - ang) % (Math.PI * 2);
      const diff = Math.min(aligned, Math.PI * 2 - aligned);
      if (diff < 0.3) { this.beam(c.pos, target); lit++; }
      else { this.beam(c.pos, c.pos.clone().addScaledVector(dir, 6)); break; }
    }
    this.lit = lit;
    this.crystals.forEach((c, i) => (c.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(i < lit ? 0xff7aa8 : 0x3a1020));
    if (lit === 4 && !this.solved) {
      this.solved = true;
      (this.altarMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0xffb347);
      this.onSolved();
    }
  }

  update(t: number) {
    for (const c of this.crystals) c.mesh.position.y = c.pos.y + Math.sin(t * 1.5 + c.pos.x) * 0.06;
    this.beamMat.opacity = 0.65 + Math.sin(t * 6) * 0.2;
  }
}
