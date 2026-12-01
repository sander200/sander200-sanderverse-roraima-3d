import * as THREE from 'three';
import { heightAt, slopeAt, mesaInfo } from './terrain';
import { POI, LAGUNA } from './layout';
import { SUMMIT } from './summit';
import { mulberry32 } from './noise';
import { gradientMap, addRim, addOutlines } from '../player/toon';

type BirdAIState = 'perched' | 'fleeing' | 'patrol' | 'returning';
type ReptileAIState = 'basking' | 'wander' | 'fleeing';

interface BirdAgent {
  root: THREE.Group;
  leftWing: THREE.Object3D;
  rightWing: THREE.Object3D;
  state: BirdAIState;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  home: THREE.Vector3;
  route: THREE.Vector3[];
  routeIdx: number;
  fleeTimer: number;
  flapPhase: number;
  cruiseSpeed: number;
  glideFactor: number;
}

interface ReptileAgent {
  root: THREE.Group;
  tail: THREE.Object3D;
  head: THREE.Object3D;
  legs: THREE.Object3D[];
  state: ReptileAIState;
  pos: THREE.Vector3;
  home: THREE.Vector3;
  target: THREE.Vector3;
  yaw: number;
  speed: number;
  timer: number;
  phase: number;
  fleeCooldown: number;
}

export interface TepuyFaunaSystem {
  group: THREE.Group;
  update: (
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    playerSpeed: number,
    onStartle?: (kind: 'bird' | 'reptile') => void,
    scareMul?: number,
  ) => void;
}

// Vectores temporales reutilizables (zero-GC en el bucle de render)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

function createBirdMesh(bodyHex: number, wingHex: number, crestHex: number): {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
} {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshToonMaterial({ color: bodyHex, gradientMap: gradientMap() });
  const wingMat = new THREE.MeshToonMaterial({ color: wingHex, gradientMap: gradientMap(), side: THREE.DoubleSide });
  const crestMat = new THREE.MeshToonMaterial({ color: crestHex, gradientMap: gradientMap() });
  const beakMat = new THREE.MeshToonMaterial({ color: 0xf0c24b, gradientMap: gradientMap() });
  addRim(bodyMat, 0.25);
  addRim(wingMat, 0.22);

  // Silueta primaria: torso aerodinámico
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 4, 7), bodyMat);
  body.rotation.x = Math.PI * 0.5;
  body.position.y = 0.22;
  root.add(body);

  // Cabeza + cresta + pico
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 7), bodyMat);
  head.position.set(0, 0.32, 0.24);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), crestMat);
  crest.position.set(0, 0.43, 0.22);
  crest.rotation.x = -0.35;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 5), beakMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, 0.31, 0.39);
  root.add(head, crest, beak);

  // Cola escalonada
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.48, 4), wingMat);
  tail.rotation.x = -Math.PI * 0.5;
  tail.scale.set(1.1, 1, 0.28);
  tail.position.set(0, 0.2, -0.44);
  root.add(tail);

  // Alas articuladas izquierda y derecha
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0, 0, 0.16,
        0.72, 0.04, 0.02,
        0.16, 0, -0.22,
        0.72, 0.04, 0.02,
        0.58, -0.02, -0.24,
        0.16, 0, -0.22,
      ],
      3,
    ),
  );
  wingGeo.computeVertexNormals();

  const leftWing = new THREE.Group();
  leftWing.position.set(0.11, 0.26, 0.04);
  leftWing.add(new THREE.Mesh(wingGeo, wingMat));

  const rightWing = new THREE.Group();
  rightWing.position.set(-0.11, 0.26, 0.04);
  const rwMesh = new THREE.Mesh(wingGeo, wingMat);
  rwMesh.scale.x = -1;
  rightWing.add(rwMesh);

  root.add(leftWing, rightWing);
  return { root, leftWing, rightWing };
}

function createReptileMesh(bodyHex: number, stripeHex: number): {
  root: THREE.Group;
  tail: THREE.Group;
  head: THREE.Group;
  legs: THREE.Object3D[];
} {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshToonMaterial({ color: bodyHex, gradientMap: gradientMap() });
  const stripeMat = new THREE.MeshToonMaterial({ color: stripeHex, gradientMap: gradientMap() });
  addRim(bodyMat, 0.28);
  addRim(stripeMat, 0.35);

  // Cuerpo estilizado de lagartija de tepuy
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 4, 7), bodyMat);
  torso.rotation.x = Math.PI * 0.5;
  torso.scale.set(1.15, 1, 0.72);
  torso.position.y = 0.09;
  root.add(torso);

  // Franja dorsal iridiscente
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.34), stripeMat);
  stripe.position.set(0, 0.15, -0.01);
  root.add(stripe);

  // Cabeza articulada con hocico y ojos
  const head = new THREE.Group();
  head.position.set(0, 0.11, 0.24);
  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), bodyMat);
  skull.rotation.x = Math.PI * 0.5;
  skull.scale.set(1.0, 1.0, 0.72);
  skull.position.z = 0.06;
  head.add(skull);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161210 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), eyeMat);
    eye.position.set(sx * 0.048, 0.028, 0.04);
    head.add(eye);
  }
  root.add(head);

  // Cola sinuosa articulada
  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.22);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.62, 5), stripeMat);
  tailMesh.rotation.x = -Math.PI * 0.5;
  tailMesh.position.z = -0.31;
  tail.add(tailMesh);
  root.add(tail);

  // 4 patas ágiles
  const legGeo = new THREE.CylinderGeometry(0.02, 0.015, 0.15, 5);
  legGeo.translate(0, -0.075, 0);
  const legs: THREE.Object3D[] = [];
  const legPos: [number, number, number][] = [
    [-0.09, 0.09, 0.14],
    [0.09, 0.09, 0.14],
    [-0.09, 0.09, -0.14],
    [0.09, 0.09, -0.14],
  ];
  for (const [lx, ly, lz] of legPos) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(lx, ly, lz);
    leg.rotation.z = lx < 0 ? 0.55 : -0.55;
    root.add(leg);
    legs.push(leg);
  }

  return { root, tail, head, legs };
}

/**
 * Fauna local interactiva con IA para la Gran Sabana y los tepuyes:
 * - Aves (gallitos de las rocas, guacamayas y tangaras) que se posan, patrullan rutas de vuelo específicas y despegan al acercarse Ka.
 * - Lagartijas endémicas de los tepuyes que toman el sol, merodean y huyen en zigzag cuando Ka se aproxima.
 */
export function buildTepuyFauna(quality: 'alta' | 'baja'): TepuyFaunaSystem {
  const group = new THREE.Group();
  group.name = 'fauna-tepuy';
  const rnd = mulberry32(823);

  const birds: BirdAgent[] = [];
  const reptiles: ReptileAgent[] = [];

  // ---------- 1. Aves con rutas de vuelo + posaderos reactivos ----------
  const birdPalettes: [number, number, number][] = [
    [0xe85d2a, 0x2a1f1c, 0xff9a38], // Gallito de las rocas (Rupicola rupicola)
    [0xc82b2b, 0x2659b8, 0xf2c94c], // Guacamaya roja y azul
    [0x2a9d8f, 0x1e4d5c, 0xf4d35e], // Tangara de tepuy
  ];

  // Rutas escénicas de vuelo alrededor de Canaima, Cañón del Churún, Salto Ángel y Cima
  const scenicRoutes: THREE.Vector3[][] = [
    [
      new THREE.Vector3(LAGUNA.x - 45, 22, LAGUNA.z + 75),
      new THREE.Vector3(LAGUNA.x + 55, 28, LAGUNA.z + 20),
      new THREE.Vector3(LAGUNA.x + 35, 32, LAGUNA.z - 65),
      new THREE.Vector3(LAGUNA.x - 60, 24, LAGUNA.z - 25),
    ],
    [
      new THREE.Vector3(75, 26, -120),
      new THREE.Vector3(115, 36, -165),
      new THREE.Vector3(POI.waterfallX + 28, 52, -210),
      new THREE.Vector3(45, 34, -170),
    ],
    [
      new THREE.Vector3(SUMMIT.crystals.x - 25, 198, SUMMIT.crystals.z + 20),
      new THREE.Vector3(SUMMIT.wazaca.x + 25, 206, SUMMIT.wazaca.z + 18),
      new THREE.Vector3(SUMMIT.wazaca.x - 30, 202, SUMMIT.wazaca.z - 28),
      new THREE.Vector3(SUMMIT.rampTop.x + 15, 196, SUMMIT.rampTop.z + 25),
    ],
  ];

  // Aves posadas cerca de zonas que Ka visita desde el inicio y a lo largo del viaje
  const perchCoords: [number, number, number][] = [
    [-25, 430, 0],
    [-37, 428, 1],
    [-48, 444, 2],
    [68, 192, 0],
    [82, 198, 2],
    [66, -112, 1],
    [98, -146, 0],
    [112, -154, 2],
    [SUMMIT.crystals.x - 10, SUMMIT.crystals.z + 8, 2],
    [SUMMIT.wazaca.x + 14, SUMMIT.wazaca.z + 12, 0],
  ];

  const maxPerch = quality === 'alta' ? perchCoords.length : 6;
  for (let i = 0; i < maxPerch; i++) {
    const [x, z, routeIdx] = perchCoords[i];
    const y = heightAt(x, z);
    if (y < 0.8) continue;
    const pal = birdPalettes[i % birdPalettes.length];
    const mesh = createBirdMesh(pal[0], pal[1], pal[2]);
    mesh.root.scale.setScalar(0.85 + rnd() * 0.35);
    mesh.root.position.set(x, y, z);
    mesh.root.rotation.y = rnd() * Math.PI * 2;
    group.add(mesh.root);

    const route = scenicRoutes[routeIdx % scenicRoutes.length];
    birds.push({
      root: mesh.root,
      leftWing: mesh.leftWing,
      rightWing: mesh.rightWing,
      state: 'perched',
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      home: new THREE.Vector3(x, y, z),
      route,
      routeIdx: i % route.length,
      fleeTimer: 0,
      flapPhase: rnd() * 6.28,
      cruiseSpeed: 9.5 + rnd() * 3.5,
      glideFactor: 0,
    });
  }

  // Aves patrullando activamente las rutas de vuelo específicas
  const patrolCount = quality === 'alta' ? 9 : 5;
  for (let i = 0; i < patrolCount; i++) {
    const route = scenicRoutes[i % scenicRoutes.length];
    const wp = route[i % route.length];
    const pal = birdPalettes[(i + 1) % birdPalettes.length];
    const mesh = createBirdMesh(pal[0], pal[1], pal[2]);
    mesh.root.scale.setScalar(1.0 + rnd() * 0.35);
    const startPos = wp.clone().add(new THREE.Vector3((rnd() - 0.5) * 14, (rnd() - 0.5) * 6, (rnd() - 0.5) * 14));
    mesh.root.position.copy(startPos);
    group.add(mesh.root);

    birds.push({
      root: mesh.root,
      leftWing: mesh.leftWing,
      rightWing: mesh.rightWing,
      state: 'patrol',
      pos: startPos,
      vel: new THREE.Vector3(1, 0, 0),
      home: startPos.clone(),
      route,
      routeIdx: (i + 1) % route.length,
      fleeTimer: 0,
      flapPhase: rnd() * 6.28,
      cruiseSpeed: 10.5 + rnd() * 4.0,
      glideFactor: 0,
    });
  }

  // ---------- 2. Reptiles pequeños (lagartijas de la Gran Sabana y cima del tepuy) ----------
  const guaranteedReptiles: [number, number][] = [
    [-28, 434],
    [-34, 440],
    [-55, 448],
    [71, 189],
    [78, 200],
    [71, -118],
    [95, -143],
    [108, -153],
    [SUMMIT.rampTop.x + 8, SUMMIT.rampTop.z + 4],
    [SUMMIT.crystals.x + 9, SUMMIT.crystals.z - 6],
    [SUMMIT.wazaca.x - 12, SUMMIT.wazaca.z + 10],
  ];

  const spawnReptile = (x: number, z: number) => {
    const y = heightAt(x, z);
    if (y < 0.9 || slopeAt(x, z, 1) > 0.72) return;
    const onSummit = y > 150;
    // Lagartija negra de tepuy (Riolama) en la cima; lagartijas verde-esmeralda/ocre en la sabana
    const bodyHex = onSummit ? 0x262d36 : rnd() < 0.5 ? 0x4f8a42 : 0x9c6f3e;
    const stripeHex = onSummit ? 0x5eb8a6 : 0xe3b84f;
    const mesh = createReptileMesh(bodyHex, stripeHex);
    mesh.root.scale.setScalar(0.85 + rnd() * 0.45);
    const yaw = rnd() * Math.PI * 2;
    mesh.root.position.set(x, y, z);
    mesh.root.rotation.y = yaw;
    group.add(mesh.root);

    reptiles.push({
      root: mesh.root,
      tail: mesh.tail,
      head: mesh.head,
      legs: mesh.legs,
      state: 'basking',
      pos: new THREE.Vector3(x, y, z),
      home: new THREE.Vector3(x, y, z),
      target: new THREE.Vector3(x, y, z),
      yaw,
      speed: 0,
      timer: 2 + rnd() * 5,
      phase: rnd() * 6.28,
      fleeCooldown: 0,
    });
  };

  for (const [x, z] of guaranteedReptiles) spawnReptile(x, z);
  const extraReptiles = quality === 'alta' ? 14 : 6;
  for (let tries = 0; tries < 220 && reptiles.length < guaranteedReptiles.length + extraReptiles; tries++) {
    const x = (rnd() - 0.5) * 280;
    const z = -180 + rnd() * 620;
    if (mesaInfo(x, z).s < 1.06) continue;
    spawnReptile(x, z);
  }

  if (quality === 'alta') addOutlines(group, 0.012, 0.09);

  // ---------- Bucle de actualización de IA (zero-GC) ----------
  const update = (
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    playerSpeed: number,
    onStartle?: (kind: 'bird' | 'reptile') => void,
    scareMul = 1,
  ) => {
    const sprintBoost = playerSpeed > 5.0 ? 4.5 : 0;

    // 1. Actualizar IA de aves
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const distPlayer = b.pos.distanceTo(playerPos);

      if (b.state === 'perched') {
        // Detección de proximidad de Ka -> despegue de huida hacia ruta aérea
        if (distPlayer < (10.5 + sprintBoost) * scareMul) {
          b.state = 'fleeing';
          b.fleeTimer = 7.5 + (i % 4) * 1.4;
          _v1.subVectors(b.pos, playerPos);
          _v1.y = 0;
          if (_v1.lengthSq() < 0.01) _v1.set(1, 0, 0);
          _v1.normalize();
          b.vel.set(_v1.x * 11, 7.5, _v1.z * 11);
          onStartle?.('bird');
        } else {
          // Respiración y mirada curiosa mientras está posada
          b.leftWing.rotation.z = THREE.MathUtils.damp(b.leftWing.rotation.z, -0.75, 6, dt);
          b.rightWing.rotation.z = THREE.MathUtils.damp(b.rightWing.rotation.z, 0.75, 6, dt);
          b.root.rotation.x = THREE.MathUtils.damp(b.root.rotation.x, 0, 6, dt);
          b.root.rotation.z = THREE.MathUtils.damp(b.root.rotation.z, 0, 6, dt);
          const hop = Math.max(0, Math.sin(t * 2.4 + b.flapPhase) - 0.92) * 1.5;
          b.root.position.set(b.pos.x, b.pos.y + hop, b.pos.z);
          continue;
        }
      }

      if (b.state === 'fleeing') {
        b.fleeTimer -= dt;
        const wp = b.route[b.routeIdx];
        _v1.subVectors(wp, b.pos);
        if (_v1.length() < 16) {
          b.routeIdx = (b.routeIdx + 1) % b.route.length;
        }
        _v1.normalize().multiplyScalar(b.cruiseSpeed * 1.25);
        b.vel.lerp(_v1, Math.min(1, dt * 2.2));
        if (b.fleeTimer <= 0) {
          // Si Ka ya se alejó de su posadero, regresa; si no, sigue patrullando
          if (b.home.distanceTo(playerPos) > 22) b.state = 'returning';
          else b.fleeTimer = 5;
        }
      } else if (b.state === 'patrol') {
        const wp = b.route[b.routeIdx];
        _v1.subVectors(wp, b.pos);
        if (_v1.length() < 14) {
          b.routeIdx = (b.routeIdx + 1) % b.route.length;
        }
        _v1.normalize().multiplyScalar(b.cruiseSpeed);
        // Evasión aérea suave si Ka se acerca mucho a su trayectoria
        if (distPlayer < 18) {
          _v2.subVectors(b.pos, playerPos).normalize();
          _v1.addScaledVector(_v2, 7.5);
          _v1.y += 4.0;
        }
        b.vel.lerp(_v1, Math.min(1, dt * 1.6));
      } else if (b.state === 'returning') {
        _v1.subVectors(b.home, b.pos);
        const distHome = _v1.length();
        if (distPlayer < 12) {
          b.state = 'fleeing';
          b.fleeTimer = 6;
        } else if (distHome < 1.2) {
          b.pos.copy(b.home);
          b.vel.set(0, 0, 0);
          b.state = 'perched';
          b.root.position.copy(b.pos);
          continue;
        } else {
          const approachSpeed = Math.min(b.cruiseSpeed, Math.max(3.5, distHome * 0.7));
          _v1.normalize().multiplyScalar(approachSpeed);
          b.vel.lerp(_v1, Math.min(1, dt * 2.4));
        }
      }

      // Avance de vuelo y altura mínima segura sobre el terreno
      b.pos.addScaledVector(b.vel, dt);
      const minY = heightAt(b.pos.x, b.pos.z) + (b.state === 'returning' ? 0.15 : 4.5);
      if (b.pos.y < minY) {
        b.pos.y = minY;
        if (b.vel.y < 0) b.vel.y = 0.8;
      }

      b.root.position.copy(b.pos);
      const hSpeed = Math.hypot(b.vel.x, b.vel.z);
      if (hSpeed > 0.2) {
        const targetYaw = Math.atan2(b.vel.x, b.vel.z);
        let dYaw = targetYaw - b.root.rotation.y;
        dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
        b.root.rotation.y += dYaw * Math.min(1, dt * 6);
        // Inclinación (banking) al girar y cabeceo al subir/descender
        const bank = THREE.MathUtils.clamp(-dYaw * 2.1, -0.65, 0.65);
        const pitch = THREE.MathUtils.clamp(-b.vel.y / Math.max(4, hSpeed) * 0.6, -0.45, 0.45);
        b.root.rotation.z = THREE.MathUtils.damp(b.root.rotation.z, bank, 5, dt);
        b.root.rotation.x = THREE.MathUtils.damp(b.root.rotation.x, pitch, 5, dt);
      }

      // Aleteo dinámico (más rápido al despegar/ascender, planeo en descenso suave)
      const climbing = b.vel.y > 0.6 || b.state === 'fleeing';
      b.glideFactor = THREE.MathUtils.damp(b.glideFactor, climbing ? 0 : 0.45, 3, dt);
      const flapFreq = b.state === 'fleeing' ? 18 : 12;
      b.flapPhase += dt * flapFreq;
      const flap = Math.sin(b.flapPhase) * (0.78 * (1 - b.glideFactor * 0.75)) + 0.08;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // 2. Actualizar IA de reptiles pequeños
    for (let i = 0; i < reptiles.length; i++) {
      const r = reptiles[i];
      r.fleeCooldown = Math.max(0, r.fleeCooldown - dt);
      const distPlayer = Math.hypot(r.pos.x - playerPos.x, r.pos.z - playerPos.z);
      const verticalDiff = Math.abs(r.pos.y - playerPos.y);
      const scareRadius = (7.2 + sprintBoost * 0.8) * scareMul;

      if (verticalDiff < 12 && distPlayer < scareRadius && r.state !== 'fleeing') {
        r.state = 'fleeing';
        r.timer = 2.6 + (i % 3) * 0.6;
        // Elegir punto de fuga opuesto a Ka con ligero zigzag
        _v3.set(r.pos.x - playerPos.x, 0, r.pos.z - playerPos.z);
        if (_v3.lengthSq() < 0.01) _v3.set(1, 0, 0);
        _v3.normalize();
        const zig = ((i % 2 === 0 ? 1 : -1) * 0.42);
        const cs = Math.cos(zig), sn = Math.sin(zig);
        const fx = _v3.x * cs - _v3.z * sn;
        const fz = _v3.x * sn + _v3.z * cs;
        r.target.set(r.pos.x + fx * 13, 0, r.pos.z + fz * 13);
        if (r.fleeCooldown <= 0) {
          r.fleeCooldown = 8;
          onStartle?.('reptile');
        }
      }

      if (r.state === 'basking') {
        r.speed = THREE.MathUtils.damp(r.speed, 0, 8, dt);
        r.timer -= dt;
        // Pequeño cabeceo territorial mientras toma el sol
        r.head.rotation.x = Math.sin(t * 3.5 + r.phase) * 0.09;
        r.tail.rotation.y = Math.sin(t * 1.4 + r.phase) * 0.1;
        if (r.timer <= 0) {
          const ang = r.phase + t * 0.7;
          const dist = 2.2 + (i % 4) * 0.8;
          const tx = r.home.x + Math.cos(ang) * dist;
          const tz = r.home.z + Math.sin(ang) * dist;
          const ty = heightAt(tx, tz);
          if (ty > 0.9 && slopeAt(tx, tz, 1) < 0.7) {
            r.target.set(tx, ty, tz);
            r.state = 'wander';
            r.timer = 3.5;
          } else {
            r.timer = 3;
          }
        }
      } else {
        const dx = r.target.x - r.pos.x;
        const dz = r.target.z - r.pos.z;
        const distT = Math.hypot(dx, dz);
        r.timer -= dt;
        const wantSpeed = r.state === 'fleeing' ? 6.2 : 1.75;
        r.speed = THREE.MathUtils.damp(r.speed, wantSpeed, 9, dt);

        if (distT < 0.6 || r.timer <= 0) {
          r.state = 'basking';
          r.timer = 2.5 + (i % 5) * 1.1;
        } else {
          const desiredYaw = Math.atan2(dx, dz);
          let dYaw = desiredYaw - r.yaw;
          dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
          r.yaw += dYaw * Math.min(1, dt * (r.state === 'fleeing' ? 14 : 6));

          const nx = r.pos.x + Math.sin(r.yaw) * r.speed * dt;
          const nz = r.pos.z + Math.cos(r.yaw) * r.speed * dt;
          const ny = heightAt(nx, nz);
          if (ny > 0.7 && slopeAt(nx, nz, 1) < 0.88) {
            r.pos.set(nx, ny, nz);
          } else {
            // Rebote suave lejos del agua o precipicio
            r.yaw += Math.PI * 0.65;
            r.target.set(r.pos.x + Math.sin(r.yaw) * 4, r.pos.y, r.pos.z + Math.cos(r.yaw) * 4);
          }
        }

        // Animación sinuosa de cola y patas al correr
        r.phase += dt * (r.state === 'fleeing' ? 24 : 11);
        r.tail.rotation.y = Math.sin(r.phase) * (r.state === 'fleeing' ? 0.55 : 0.25);
        r.head.rotation.y = -Math.sin(r.phase) * 0.16;
        for (let k = 0; k < r.legs.length; k++) {
          const dir = k % 2 === 0 ? 1 : -1;
          r.legs[k].rotation.x = Math.sin(r.phase + (k < 2 ? 0 : Math.PI)) * 0.55 * dir;
        }
      }

      r.root.position.set(r.pos.x, r.pos.y + 0.01, r.pos.z);
      r.root.rotation.y = r.yaw;
    }
  };

  return { group, update };
}
