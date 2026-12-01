import * as THREE from 'three';
import { heightAt } from './terrain';
import { toon } from '../player/toon';

export const VILLAGE = { x: -68, z: 492 };

function dry(x: number, z: number) {
  const ok = (px: number, pz: number) => {
    const h = heightAt(px, pz);
    return h > 0.8 && h < 10 ? h : 0;
  };
  if (ok(x, z)) return { x, z, y: ok(x, z) };
  for (let r = 2; r <= 36; r += 2) {
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const nx = x + Math.sin(ang) * r;
      const nz = z + Math.cos(ang) * r;
      const h = ok(nx, nz);
      if (h) return { x: nx, z: nz, y: h };
    }
  }
  return { x, z, y: Math.max(0.4, heightAt(x, z)) };
}

function churuata(scale = 1) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.5 * scale, 1.7 * scale, 1.3 * scale, 10), toon(0xc4a574));
  wall.position.y = 0.65 * scale;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15 * scale, 1.7 * scale, 10), toon(0x8d5a32));
  roof.position.y = 1.7 * scale;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.45 * scale, 0.7 * scale, 0.08), toon(0x3a2418));
  door.position.set(0, 0.45 * scale, 1.55 * scale);
  g.add(wall, roof, door);
  return g;
}

function person(shirt: number) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.62, 4, 8), toon(shirt));
  body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), toon(0xd7a07a));
  head.position.y = 1.55;
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 3, 6), toon(0x2c3340));
  legs.position.y = 0.35;
  g.add(body, head, legs);
  return g;
}

export interface Clue {
  id: string;
  mesh: THREE.Object3D;
  x: number;
  z: number;
  taken: boolean;
}

export function buildVillage() {
  const group = new THREE.Group();
  group.name = 'aldeia';
  const spots = [dry(VILLAGE.x, VILLAGE.z), dry(VILLAGE.x + 7, VILLAGE.z + 2), dry(VILLAGE.x - 6, VILLAGE.z + 4)];
  spots.forEach((s, i) => {
    const hut = churuata(i === 0 ? 1.15 : 0.95);
    hut.position.set(s.x, s.y, s.z);
    group.add(hut);
  });
  const fire = dry(VILLAGE.x + 1, VILLAGE.z + 5);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.25, 8), toon(0x4a4038));
  pot.position.set(fire.x, fire.y + 0.2, fire.z);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 6), new THREE.MeshBasicMaterial({ color: 0xffb15a }));
  flame.position.set(fire.x, fire.y + 0.45, fire.z);
  const line = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.04), toon(0xefe6d4));
  line.position.set(fire.x + 2, fire.y + 1.5, fire.z);
  group.add(pot, flame, line);

  const elderSpot = dry(VILLAGE.x + 2, VILLAGE.z + 3);
  const elder = person(0x3d6e8a);
  elder.position.set(elderSpot.x, elderSpot.y, elderSpot.z);
  elder.name = 'teresa';
  group.add(elder);

  const guideSpot = dry(VILLAGE.x - 3, VILLAGE.z + 6);
  const guide = person(0xc46a3a);
  guide.position.set(guideSpot.x, guideSpot.y, guideSpot.z);
  guide.name = 'marcos';
  group.add(guide);

  const boysSpot = dry(-92, 158);
  const boys = new THREE.Group();
  for (const dx of [-0.5, 0.5]) {
    const kid = person(dx < 0 ? 0xd8d2c4 : 0x6d8f5a);
    kid.scale.setScalar(0.72);
    kid.position.set(dx, 0, 0);
    boys.add(kid);
  }
  boys.position.set(boysSpot.x, boysSpot.y, boysSpot.z);
  boys.name = 'meninos';
  group.add(boys);

  const clueDefs: [string, number, number, number][] = [
    ['bone', -14, 448, 0x2a3a6a],
    ['pulseira', 74, 308, 0xe07aa8],
    ['pegadas', 28, 178, 0xc4a574],
    ['leite', 36, -70, 0xd5d8df],
  ];
  const clues: Clue[] = clueDefs.map(([id, x, z, color]) => {
    const s = dry(x, z);
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: color as number }));
    mesh.position.set(s.x, s.y + 0.45, s.z);
    group.add(mesh);
    return { id, mesh, x: s.x, z: s.z, taken: false };
  });

  const trash: THREE.Object3D[] = [];
  for (const [x, z] of [[-20, 430], [8, 390], [VILLAGE.x + 4, VILLAGE.z + 1]] as [number, number][]) {
    const s = dry(x, z);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), toon(0x8a9aa8));
    can.position.set(s.x, s.y + 0.1, s.z);
    group.add(can);
    trash.push(can);
  }

  const rockS = dry(VILLAGE.x + 5, VILLAGE.z - 2);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), toon(0x6a625c));
  rock.position.set(rockS.x, rockS.y + 0.3, rockS.z);
  group.add(rock);

  const plantS = dry(-12, 460);
  const plant = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 6), toon(0x3f8f45));
  plant.position.set(plantS.x, plantS.y + 0.25, plantS.z);
  group.add(plant);

  const shortcut = new THREE.Group();
  shortcut.visible = false;
  const a = dry(VILLAGE.x + 8, VILLAGE.z - 6);
  const b = dry(-40, 460);
  for (const s of [a, b]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 5), toon(0x6a4632));
    post.position.set(s.x, s.y + 0.7, s.z);
    shortcut.add(post);
  }
  group.add(shortcut);

  return {
    group,
    elder: elderSpot,
    guide: guideSpot,
    boys: boysSpot,
    rock: rockS,
    plant: plantS,
    clues,
    trash,
    shortcut,
    shortcutFrom: a,
    shortcutTo: b,
  };
}
