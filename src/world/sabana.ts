import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, slopeAt, distToRiver, mesaInfo } from './terrain';
import { mulberry32 } from './noise';
import { toon, addRim, gradientMap, addOutlines } from '../player/toon';
import { MESAS } from './layout';

// Detalle de la Gran Sabana: pasto dorado que se mece, helechos, rocas, churuatas pemón, mariposas y tepuyes lejanos.

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

export function buildSabana(quality: 'alta' | 'baja') {
  const group = new THREE.Group(); group.name = 'sabana';
  const rnd = mulberry32(99);
  const uTime = { value: 0 };
  const uWind = { value: new THREE.Vector2(0.25, 0.12) };
  // Posición actual de Ka, dirección/velocidad suavizada y estela elástica para rebote natural
  const uPlayerPos = { value: new THREE.Vector3(0, -999, 0) };
  const uPlayerMove = { value: new THREE.Vector3(0, 0, 0) }; // x,z = dir movimiento, y = rapidez 0..1
  const uWake = { value: new THREE.Vector4(0, -999, 0, 0) }; // x,y,z = estela rezagada, w = intensidad 0..1

  // ---------- pasto dorado (rejilla que sigue al jugador, celdas fijas al mundo) ----------
  const blades: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) {
    const g = new THREE.PlaneGeometry(0.06, 0.6, 1, 3); g.translate(0, 0.3, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = Math.max(0, p.getY(i)); p.setX(i, p.getX(i) * (1 - y / 0.65)); p.setZ(i, y * y * 0.35); } // hoja que se curva
    g.rotateY(k * 0.9 + Math.sin(k) * 0.4); g.translate(Math.cos(k * 2.3) * 0.25, 0, Math.sin(k * 2.3) * 0.25);
    blades.push(g);
  }
  const grassGeo = BufferGeometryUtils.mergeGeometries(blades)!;
  const grassMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap(), side: THREE.DoubleSide });
  grassMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uWind = uWind;
    sh.uniforms.uPlayerPos = uPlayerPos;
    sh.uniforms.uPlayerMove = uPlayerMove;
    sh.uniforms.uWake = uWake;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime;
uniform vec2 uWind;
uniform vec3 uPlayerPos;
uniform vec3 uPlayerMove;
uniform vec4 uWake;
varying float vH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = position.y;
        vec3 ip = instanceMatrix[3].xyz;
        float hNorm = clamp(position.y / 0.6, 0.0, 1.0);
        float bend = hNorm * hNorm;
        float wMag = length(uWind);
        float sway = sin(uTime * (1.8 + wMag * 1.4) + ip.x * 0.15 + ip.z * 0.11) * (0.5 + wMag * 0.45) + sin(uTime * 3.4 + ip.x * 0.4) * 0.22;
        vec3 worldDisp = vec3(sway * 0.16 + uWind.x * 0.2, 0.0, sway * 0.08 + uWind.y * 0.2);

        // Reacción física al paso de Ka (empuje radial real en espacio mundo + estela de retorno)
        vec2 toPlant = ip.xz - uPlayerPos.xz;
        float distP = length(toPlant);
        float yMaskP = 1.0 - smoothstep(1.2, 3.0, abs(ip.y - uPlayerPos.y));
        float pushP = (1.0 - smoothstep(0.18, 2.15, distP)) * yMaskP;
        vec2 dirP = distP > 0.001 ? toPlant / distP : vec2(1.0, 0.0);

        vec2 toWake = ip.xz - uWake.xz;
        float distW = length(toWake);
        float yMaskW = 1.0 - smoothstep(1.2, 3.0, abs(ip.y - uWake.y));
        float pushW = (1.0 - smoothstep(0.15, 1.75, distW)) * yMaskW * uWake.w * 0.65;
        vec2 dirW = distW > 0.001 ? toWake / distW : dirP;

        float totalPush = clamp(pushP + pushW, 0.0, 1.25);
        float rustle = sin(uTime * 11.5 + ip.x * 3.1 + ip.z * 2.7) * 0.09 * totalPush * (0.35 + uPlayerMove.y * 0.9);
        vec2 kaWorldPush = dirP * (pushP * (0.58 + uPlayerMove.y * 0.22))
          + dirW * (pushW * 0.42)
          + uPlayerMove.xz * (pushP * 0.24)
          + vec2(-dirP.y, dirP.x) * rustle;

        worldDisp.x += kaWorldPush.x;
        worldDisp.z += kaWorldPush.y;

        // Proyectar desplazamiento mundo a los ejes locales de la instancia rotada
        vec3 ax = normalize(instanceMatrix[0].xyz + vec3(1e-5, 0.0, 0.0));
        vec3 az = normalize(instanceMatrix[2].xyz + vec3(0.0, 0.0, 1e-5));
        transformed.x += dot(worldDisp, ax) * bend;
        transformed.z += dot(worldDisp, az) * bend;
        transformed.y *= 1.0 - clamp(totalPush, 0.0, 1.0) * 0.44 * bend;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(0.55, 1.15, clamp(vH / 0.6, 0.0, 1.0));');
  };
  addRim(grassMat, 0.12);
  grassMat.customProgramCacheKey = () => 'sabana-grass-reactive-v2';
  const CELLS = quality === 'alta' ? 46 : 30, SP = quality === 'alta' ? 1.9 : 2.4;
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, CELLS * CELLS);
  grass.frustumCulled = false; grass.receiveShadow = true;
  const gold = new THREE.Color(0xe0b84a), green = new THREE.Color(0x8fbf45), tmpC = new THREE.Color();
  for (let i = 0; i < CELLS * CELLS; i++) grass.setColorAt(i, gold);
  group.add(grass);
  let lastCx = 1e9, lastCz = 1e9;
  const d = new THREE.Object3D();
  const refreshGrass = (px: number, pz: number) => {
    const cx = Math.round(px / SP), cz = Math.round(pz / SP);
    if (cx === lastCx && cz === lastCz) return;
    lastCx = cx; lastCz = cz;
    let k = 0;
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const gx = cx + i - CELLS / 2, gz = cz + j - CELLS / 2;
      const hr = hash(gx, gz);
      const x = gx * SP + (hr - 0.5) * SP, z = gz * SP + (hash(gz, gx) - 0.5) * SP;
      const y = heightAt(x, z);
      const ok = y > 1.6 && mesaInfo(x, z).s > 1.03 && slopeAt(x, z, 1) < 0.7;
      const dr = distToRiver(x, z);
      d.position.set(x, y - 0.05, z); d.rotation.set(0, hr * 6.28, 0);
      const s = ok ? 0.6 + hr * 0.6 : 0;
      d.scale.set(s, s * (0.8 + hash(gx + 7, gz) * 0.7), s); d.updateMatrix();
      grass.setMatrixAt(k, d.matrix);
      tmpC.copy(gold).lerp(green, Math.min(1, Math.max(0, 1 - dr / 40) + (hash(gx * 3, gz) - 0.5) * 0.4));
      grass.setColorAt(k, tmpC);
      k++;
    }
    grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  };

  // ---------- helechos en la selva de galería y bordes de sendero (reactivos al paso de Ka) ----------
  const fernGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 7; k++) { const g = new THREE.ConeGeometry(0.18, 1.2, 3, 2, true); g.scale(1, 1, 0.25); g.translate(0, 0.6, 0); g.rotateX(0.9); g.rotateY(k * 0.9); parts.push(g.toNonIndexed()); }
    return BufferGeometryUtils.mergeGeometries(parts)!;
  })();
  const fernMat = new THREE.MeshToonMaterial({ color: 0x3f8f3a, gradientMap: gradientMap(), side: THREE.DoubleSide });
  fernMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uWind = uWind;
    sh.uniforms.uPlayerPos = uPlayerPos;
    sh.uniforms.uPlayerMove = uPlayerMove;
    sh.uniforms.uWake = uWake;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime;
uniform vec2 uWind;
uniform vec3 uPlayerPos;
uniform vec3 uPlayerMove;
uniform vec4 uWake;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz;
        float frondReach = clamp(length(position.xz) * 0.9 + max(position.y, 0.0) * 0.65, 0.0, 1.2);
        float tipFlex = frondReach * frondReach;

        // Mecido suave de los helechos con el viento local
        float wMag = length(uWind);
        float fSway = sin(uTime * (1.6 + wMag * 1.1) + ip.x * 0.22 + ip.z * 0.17) * (0.06 + wMag * 0.06);
        vec3 worldDisp = vec3(fSway + uWind.x * 0.1, 0.0, fSway * 0.65 + uWind.y * 0.1);

        // Separación y arqueo físico de frondas al caminar Ka entre los helechos
        vec2 toFern = ip.xz - uPlayerPos.xz;
        float distP = length(toFern);
        float yMaskP = 1.0 - smoothstep(1.4, 3.4, abs(ip.y - uPlayerPos.y));
        float pushP = (1.0 - smoothstep(0.25, 2.55, distP)) * yMaskP;
        vec2 dirP = distP > 0.001 ? toFern / distP : vec2(0.0, 1.0);

        vec2 toWake = ip.xz - uWake.xz;
        float distW = length(toWake);
        float yMaskW = 1.0 - smoothstep(1.4, 3.4, abs(ip.y - uWake.y));
        float pushW = (1.0 - smoothstep(0.2, 2.1, distW)) * yMaskW * uWake.w * 0.72;
        vec2 dirW = distW > 0.001 ? toWake / distW : dirP;

        float totalPush = clamp(pushP + pushW, 0.0, 1.3);
        float flutter = sin(uTime * 13.0 + ip.x * 4.2 + ip.z * 3.7 + position.x * 5.0) * 0.11 * totalPush * (0.4 + uPlayerMove.y * 0.9);
        vec2 kaWorldPush = dirP * (pushP * (0.64 + uPlayerMove.y * 0.25))
          + dirW * (pushW * 0.45)
          + uPlayerMove.xz * (pushP * 0.28)
          + vec2(-dirP.y, dirP.x) * flutter;

        worldDisp.x += kaWorldPush.x;
        worldDisp.z += kaWorldPush.y;

        vec3 ax = normalize(instanceMatrix[0].xyz + vec3(1e-5, 0.0, 0.0));
        vec3 az = normalize(instanceMatrix[2].xyz + vec3(0.0, 0.0, 1e-5));
        transformed.x += dot(worldDisp, ax) * tipFlex;
        transformed.z += dot(worldDisp, az) * tipFlex;
        // Las frondas se agachan y ceden al contacto con las piernas de Ka
        transformed.y -= clamp(totalPush, 0.0, 1.1) * 0.34 * tipFlex;`);
  };
  addRim(fernMat, 0.2);
  fernMat.customProgramCacheKey = () => 'sabana-fern-reactive-v2';

  const nF = quality === 'alta' ? 980 : 440;
  const ferns = new THREE.InstancedMesh(fernGeo, fernMat, nF);
  ferns.frustumCulled = false;
  let f = 0, tr = 0;
  const fernTint = new THREE.Color();
  // Helechos adicionales cerca del sendero de Canaima, Isla Ratón y Mirador Laime para contacto inmediato
  const fernHotspots = [
    { x: -30, z: 428, r: 22, n: quality === 'alta' ? 42 : 20 },
    { x: 64, z: -112, r: 26, n: quality === 'alta' ? 48 : 22 },
    { x: 102, z: -146, r: 24, n: quality === 'alta' ? 42 : 20 },
  ];
  for (const spot of fernHotspots) {
    let placed = 0, tries = 0;
    while (placed < spot.n && f < nF && tries < spot.n * 18) {
      tries++;
      const a = rnd() * Math.PI * 2;
      const rr = 3.5 + rnd() * spot.r;
      const x = spot.x + Math.cos(a) * rr;
      const z = spot.z + Math.sin(a) * rr;
      const y = heightAt(x, z);
      if (y < 1.3 || mesaInfo(x, z).s < 1.04 || slopeAt(x, z) > 0.62) continue;
      d.position.set(x, y - 0.1, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(0.75 + rnd() * 0.85); d.updateMatrix();
      ferns.setMatrixAt(f, d.matrix);
      fernTint.setHSL(0.31 + (rnd() - 0.5) * 0.05, 0.52, 0.34 + rnd() * 0.14);
      ferns.setColorAt(f, fernTint);
      f++; placed++;
    }
  }
  while (f < nF && tr < nF * 40) {
    tr++;
    const x = (rnd() - 0.5) * 900, z = (rnd() - 0.5) * 900, y = heightAt(x, z);
    if (y < 1 || distToRiver(x, z) > 30 || mesaInfo(x, z).s < 1.05 || slopeAt(x, z) > 0.6) continue;
    d.position.set(x, y - 0.1, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(0.8 + rnd() * 0.9); d.updateMatrix();
    ferns.setMatrixAt(f, d.matrix);
    fernTint.setHSL(0.31 + (rnd() - 0.5) * 0.06, 0.5, 0.32 + rnd() * 0.15);
    ferns.setColorAt(f, fernTint);
    f++;
  }
  ferns.count = f;
  if (ferns.instanceColor) ferns.instanceColor.needsUpdate = true;
  group.add(ferns);

  // ---------- rocas dispersas de arenisca ----------
  const boulderGeo = new THREE.DodecahedronGeometry(1, 1);
  { const p = boulderGeo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const n = 1 + Math.sin(p.getX(i) * 4 + p.getZ(i) * 3) * 0.12; p.setXYZ(i, p.getX(i) * n, p.getY(i) * 0.7 * n, p.getZ(i) * n); } boulderGeo.computeVertexNormals(); }
  const nB = quality === 'alta' ? 260 : 140;
  const boulders = new THREE.InstancedMesh(boulderGeo, toon(0x9a6a58, { rim: 0.15 }), nB);
  boulders.castShadow = true;
  let b = 0; tr = 0;
  const blockers: { x: number; z: number; r: number }[] = [];
  while (b < nB && tr < nB * 40) {
    tr++;
    const x = (rnd() - 0.5) * 900, z = (rnd() - 0.5) * 900, y = heightAt(x, z);
    if (y < 1 || mesaInfo(x, z).s < 1.05 || (Math.hypot(x + 30, z - 436) < 25 || Math.hypot(x - 74, z - 194) < 32) || distToRiver(x, z) < 10) continue;
    const s = 0.6 + rnd() * rnd() * 3;
    d.position.set(x, y + s * 0.15, z); d.rotation.set(rnd(), rnd() * 6, rnd() * 0.3); d.scale.setScalar(s); d.updateMatrix(); boulders.setMatrixAt(b++, d.matrix);
    if (s > 1.4) blockers.push({ x, z, r: s * 0.9 });
  }
  boulders.count = b; group.add(boulders);

  // torre de arenisca (como os monólitos do topo do Roraima)
  const hoodooMat = toon(0x8a5640);
  const capMat = toon(0x4a433c);
  for (const [hx, hz, scale] of [[-92, 470, 1], [150, 455, 0.75], [-40, 250, 1.15]] as [number, number, number][]) {
    const rock = new THREE.Group();
    const slices: [number, number, number][] = [[0.85, 1.5, 0], [1.25, 0.55, 1.35], [0.62, 0.85, 1.9], [1.45, 0.42, 2.7]];
    for (const [rad, hgt, y] of slices) {
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad, hgt, 8), y > 2 ? capMat : hoodooMat);
      disk.position.y = y * scale; disk.scale.setScalar(scale); rock.add(disk);
    }
    const py = heightAt(hx, hz);
    if (py < 0.4 || py > 40) continue;
    rock.position.set(hx, py, hz);
    group.add(rock);
    blockers.push({ x: hx, z: hz, r: 1.3 * scale });
  }

  // ---------- aldea pemón con churuatas (cerca de la laguna) ----------
  const village = new THREE.Group();
  const thatch = toon(0xc9a24a, { rim: 0.25 }), wood = toon(0x7a5032), mud = toon(0xd8b48a);
  const VC = { x: 74, z: 194 };
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.28 + 0.4, r = k === 0 ? 0 : 16 + (k % 2) * 6;
    const x = VC.x + Math.cos(a) * r, z = VC.z + Math.sin(a) * r;
    const big = k === 0;
    const h = new THREE.Group();
    const R = big ? 5.5 : 3.2;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.82, R * 0.85, 1.8, 18, 1, true), mud); wall.position.y = 0.9;
    (wall.material as THREE.Material).side = THREE.DoubleSide;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R * 1.12, R * 1.25, 20, 3), thatch); roof.position.y = 1.8 + R * 0.6;
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8), wood); ridge.position.y = 1.8 + R * 1.22;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.5), toon(0x2a1a10)); door.position.set(0, 0.75, R * 0.85 + 0.02);
    h.add(wall, roof, ridge, door);
    h.position.set(x, heightAt(x, z) - 0.1, z); h.lookAt(VC.x, h.position.y, VC.z); if (big) h.rotation.y = 0;
    village.add(h); blockers.push({ x, z, r: R * 0.9 });
  }
  // fogón
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 8), new THREE.MeshBasicMaterial({ color: 0xff9a30 }));
  fire.position.set(VC.x + 9, heightAt(VC.x + 9, VC.z) + 0.5, VC.z); village.add(fire);
  addOutlines(village, 0.03);
  group.add(village);

  // ---------- mariposas (morpho azul y amarillas) ----------
  const nBut = quality === 'alta' ? 40 : 18;
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.18, 0, 0.1, -0.15, 0, -0.12, 0, 0, 0, 0.18, 0, 0.1, 0.15, 0, -0.12], 3));
  wingGeo.computeVertexNormals();
  const butMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const butterflies = new THREE.InstancedMesh(wingGeo, butMat, nBut);
  butterflies.frustumCulled = false;
  const bseed = Array.from({ length: nBut }, (_, i) => ({ a: rnd() * 6.28, r: 4 + rnd() * 22, h: 0.8 + rnd() * 2, sp: 0.3 + rnd() * 0.5, ph: rnd() * 6 }));
  const bcol = new THREE.Color();
  bseed.forEach((_, i) => butterflies.setColorAt(i, bcol.setHex(i % 3 === 0 ? 0x2a7fff : i % 3 === 1 ? 0xffd23a : 0xff7a2a)));
  group.add(butterflies);

  // ---------- tepuyes lejanos en el horizonte ----------
  const far = new THREE.Group();
  const farMat = new THREE.MeshBasicMaterial({ color: 0xb08968, fog: false });
  const farMat2 = new THREE.MeshBasicMaterial({ color: 0x9aafc4, fog: false });
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * 6.28 + rnd() * 0.3, dist = 1500 + rnd() * 700;
    const w = 140 + rnd() * 260, h = 120 + rnd() * 160;
    const g = new THREE.CylinderGeometry(w * 0.48, w * 0.5 + h * 0.15, h, 10, 1);
    const m = new THREE.Mesh(g, k % 2 ? farMat : farMat2);
    m.position.set(Math.cos(a) * dist, h / 2 - 30, Math.sin(a) * dist); m.scale.z = 0.6; m.rotation.y = rnd() * 3;
    far.add(m);
  }
  group.add(far);

  const prevPlayer = new THREE.Vector3();
  let hasPrev = false;
  const update = (t: number, player: THREE.Vector3, windX = 0.25, windZ = 0.12, dt = 0.016, playerSpeed = 0) => {
    uTime.value = t;
    uWind.value.set(windX, windZ);
    if (!hasPrev) {
      prevPlayer.copy(player);
      uPlayerPos.value.copy(player);
      uWake.value.set(player.x, player.y, player.z, 0);
      hasPrev = true;
    }
    const safeDt = Math.max(0.001, Math.min(dt, 0.08));
    const dx = player.x - prevPlayer.x;
    const dz = player.z - prevPlayer.z;
    const stepLen = Math.hypot(dx, dz);
    const moveDirX = stepLen > 0.002 ? dx / stepLen : 0;
    const moveDirZ = stepLen > 0.002 ? dz / stepLen : 0;
    const speedNorm = THREE.MathUtils.clamp(Math.max(playerSpeed, stepLen / safeDt) / 7.5, 0, 1);

    // Suavizado exponencial para dirección de barrido y estela elástica de hierba/helechos
    const kMove = 1 - Math.exp(-8 * safeDt);
    uPlayerPos.value.copy(player);
    uPlayerMove.value.x += (moveDirX * speedNorm - uPlayerMove.value.x) * kMove;
    uPlayerMove.value.y += (speedNorm - uPlayerMove.value.y) * kMove;
    uPlayerMove.value.z += (moveDirZ * speedNorm - uPlayerMove.value.z) * kMove;

    const kWake = 1 - Math.exp(-2.8 * safeDt);
    uWake.value.x += (player.x - uWake.value.x) * kWake;
    uWake.value.y += (player.y - uWake.value.y) * kWake;
    uWake.value.z += (player.z - uWake.value.z) * kWake;
    const targetWake = speedNorm > 0.08 ? Math.min(1, 0.45 + speedNorm * 0.7) : 0;
    uWake.value.w += (targetWake - uWake.value.w) * (1 - Math.exp(-3.2 * safeDt));
    prevPlayer.copy(player);

    refreshGrass(player.x, player.z);
    for (let i = 0; i < nBut; i++) {
      const s = bseed[i];
      const a = s.a + t * s.sp;
      d.position.set(player.x + Math.cos(a) * s.r, 0, player.z + Math.sin(a * 1.3) * s.r);
      d.position.y = heightAt(d.position.x, d.position.z) + s.h + Math.sin(t * 2 + s.ph) * 0.4;
      if (d.position.y < 1.2 || mesaInfo(d.position.x, d.position.z).s < 1.0) d.position.y = -999;
      d.rotation.set(0, a + Math.PI / 2, 0);
      const flap = Math.abs(Math.sin(t * 14 + s.ph));
      d.scale.set(0.6 + flap * 0.6, 1, 1); d.updateMatrix(); butterflies.setMatrixAt(i, d.matrix);
    }
    butterflies.instanceMatrix.needsUpdate = true;
    far.position.set(player.x * 0.9, 0, player.z * 0.9);
  };
  return { group, update, blockers, villageCenter: VC, mesasRef: MESAS.length, uPlayerPos, uPlayerMove, uWake };
}
