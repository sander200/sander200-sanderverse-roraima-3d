import * as THREE from 'three';
import { heightAt } from '../world/terrain';

/** Roupa de banho: a polo sai, a bermuda vira calção. Nunca fica sem a peça de baixo. */
export function createSwimKit() {
  const pile = new THREE.Group();
  pile.name = 'roupa';
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.28), new THREE.MeshBasicMaterial({ color: 0xf4f4f8 }));
  const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.26), new THREE.MeshBasicMaterial({ color: 0xc4b48a }));
  shorts.position.set(0.05, 0.08, 0.04);
  pile.add(shirt, shorts);
  pile.visible = false;
  let trunks = false;
  let shore = new THREE.Vector3();

  function drop(x: number, z: number) {
    let sx = x, sz = z;
    for (let r = 0; r <= 14; r += 1) {
      let found = false;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const nx = x + Math.sin(ang) * r;
        const nz = z + Math.cos(ang) * r;
        const h = heightAt(nx, nz);
        if (h > 0.45 && h < 6) { sx = nx; sz = nz; found = true; break; }
      }
      if (found) break;
    }
    const y = heightAt(sx, sz);
    pile.position.set(sx, y + 0.05, sz);
    pile.visible = true;
    shore.set(sx, y, sz);
    trunks = true;
  }

  function wear() {
    pile.visible = false;
    trunks = false;
  }

  return {
    pile,
    get trunks() { return trunks; },
    set trunks(v: boolean) { trunks = v; },
    shore,
    drop,
    wear,
    near(x: number, z: number) {
      return pile.visible && Math.hypot(pile.position.x - x, pile.position.z - z) < 1.8;
    },
  };
}
