import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, slopeAt, mesaInfo, distToRiver } from './terrain';
import { mulberry32 } from './noise';
import { WORLD_SIZE } from './layout';

/** Moriche (Mauritia flexuosa): palma 100% 3D con tronco segmentado curvo y corona de 12 pencas arqueadas. */
function moricheGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  const segs = 5;
  const segH = 2.05;
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const rBot = 0.34 - t0 * 0.13 + (s === 0 ? 0.08 : 0);
    const rTop = 0.34 - t1 * 0.13;
    const g = new THREE.CylinderGeometry(rTop, rBot, segH + 0.08, 7);
    const leanX = Math.sin(t0 * Math.PI * 0.7) * 0.32;
    g.translate(leanX, s * segH + segH * 0.5, 0);
    trunkParts.push(g.toNonIndexed());
  }
  // Racimo de frutos de moriche bajo la copa
  const fruit = new THREE.DodecahedronGeometry(0.42, 0);
  fruit.scale(1.0, 0.75, 1.0);
  fruit.translate(0.32, 9.75, 0);
  trunkParts.push(fruit.toNonIndexed());
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;

  // 12 pencas 3D arqueadas en dos coronas escalonadas (superior e inferior)
  const leaves: THREE.BufferGeometry[] = [];
  const makeFrond = (angle: number, pitch: number, len: number, width: number, yOff: number) => {
    const inner = new THREE.ConeGeometry(width, len * 0.58, 4, 1, false);
    inner.scale(1.0, 1.0, 0.28);
    inner.rotateX(Math.PI / 2 + pitch);
    inner.translate(0, 0.25, len * 0.34);

    const tip = new THREE.ConeGeometry(width * 0.72, len * 0.52, 4, 1, false);
    tip.scale(1.0, 1.0, 0.22);
    tip.rotateX(Math.PI / 2 + pitch + 0.42);
    tip.translate(0, -0.22, len * 0.78);

    const frond = BufferGeometryUtils.mergeGeometries([inner.toNonIndexed(), tip.toNonIndexed()])!;
    frond.rotateY(angle);
    frond.translate(0.32, yOff, 0);
    leaves.push(frond);
  };
  for (let i = 0; i < 8; i++) {
    makeFrond((i / 8) * Math.PI * 2, 0.42 + (i % 2) * 0.12, 4.3, 0.95, 10.1);
  }
  for (let i = 0; i < 4; i++) {
    makeFrond((i / 4) * Math.PI * 2 + 0.4, 0.08, 3.2, 0.78, 10.55);
  }
  const crown = BufferGeometryUtils.mergeGeometries(leaves)!;
  crown.computeVertexNormals();
  return { trunk, crown };
}

/** Árbol de selva de galería 100% 3D: tronco con raíces tabulares, horquilla y copa frondosa multicapa. */
function jungleTreeGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(0.32, 0.58, 7.4, 7);
  main.translate(0, 3.7, 0);
  trunkParts.push(main.toNonIndexed());

  // 3 raíces tabulares (contrafuertes tropicales)
  for (let r = 0; r < 3; r++) {
    const root = new THREE.ConeGeometry(0.45, 2.2, 4);
    root.rotateZ(0.38);
    root.translate(0.55, 0.95, 0);
    root.rotateY((r / 3) * Math.PI * 2 + 0.3);
    trunkParts.push(root.toNonIndexed());
  }
  // 2 ramas principales en horquilla
  for (const [ang, lean] of [[0.4, 0.45], [3.5, 0.42]] as const) {
    const br = new THREE.CylinderGeometry(0.16, 0.26, 3.1, 5);
    br.rotateZ(lean);
    br.translate(0.7, 6.8, 0);
    br.rotateY(ang);
    trunkParts.push(br.toNonIndexed());
  }
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;

  // Copa 3D en 5 volúmenes orgánicos escalonados
  const puffs: [number, number, number, number, number][] = [
    [0.0, 8.6, 0.0, 3.3, 0.86],
    [2.1, 7.6, 0.9, 2.45, 0.82],
    [-2.0, 7.8, -0.8, 2.55, 0.84],
    [0.6, 7.3, -2.0, 2.2, 0.80],
    [-0.7, 9.7, 0.8, 2.1, 0.88],
  ];
  const crownParts = puffs.map(([x, y, z, r, sy]) => {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1.08, sy, 1.02);
    g.translate(x, y, z);
    return g.toNonIndexed();
  });
  const crown = BufferGeometryUtils.mergeGeometries(crownParts)!;
  crown.computeVertexNormals();
  return { trunk, crown };
}

export interface VegetationSystem {
  group: THREE.Group;
  update: (t: number, windX: number, windZ: number) => void;
}

export function buildVegetation(seed = 7, density = 1): VegetationSystem {
  const group = new THREE.Group();
  group.name = 'vegetacion';
  const rnd = mulberry32(seed);
  const mor = moricheGeometry();
  const jun = jungleTreeGeometry();

  const uTime = { value: 0 };
  const uWind = { value: new THREE.Vector2(0.2, 0.1) };

  const addCanopyWind = (mat: THREE.MeshStandardMaterial, swayStartY: number, strength: number) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTreeTime = uTime;
      sh.uniforms.uTreeWind = uWind;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTreeTime;\nuniform vec2 uTreeWind;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hFactor = clamp((position.y - ${swayStartY.toFixed(1)}) * 0.25, 0.0, 1.0);
          #ifdef USE_INSTANCING
          float phase = instanceMatrix[3][0] * 0.17 + instanceMatrix[3][2] * 0.13;
          #else
          float phase = 0.0;
          #endif
          float gust = sin(uTreeTime * 1.65 + phase) * 0.65 + sin(uTreeTime * 2.9 + phase * 1.7) * 0.35;
          transformed.x += (uTreeWind.x * 0.55 + gust * 0.45) * hFactor * ${strength.toFixed(3)};
          transformed.z += (uTreeWind.y * 0.55 + cos(uTreeTime * 1.45 + phase) * 0.35) * hFactor * ${strength.toFixed(3)};`,
        );
    };
  };

  const morBark = new THREE.MeshStandardMaterial({ color: 0x6a503c, roughness: 0.96, flatShading: true });
  const junBark = new THREE.MeshStandardMaterial({ color: 0x4f3828, roughness: 0.98, flatShading: true });
  const palmMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  const leafyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const bromeliaMat = new THREE.MeshStandardMaterial({ color: 0xb8462c, roughness: 0.78, flatShading: true });

  addCanopyWind(palmMat, 8.2, 0.26);
  addCanopyWind(leafyMat, 6.2, 0.14);

  const nMor = Math.round(520 * density);
  const nJun = Math.round(880 * density);
  const nBush = Math.round(1350 * density);
  const nBro = Math.round(260 * density);

  const morT = new THREE.InstancedMesh(mor.trunk, morBark, nMor);
  const morC = new THREE.InstancedMesh(mor.crown, palmMat, nMor);
  const junT = new THREE.InstancedMesh(jun.trunk, junBark, nJun);
  const junC = new THREE.InstancedMesh(jun.crown, leafyMat, nJun);
  const bushM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.95, 0), bushMat, nBush);
  const bro = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 0.92, 5), bromeliaMat, nBro);

  // Las pencas de moriche son hojas abiertas finas: sin contorno negro pesado para mantener silueta ligera y fluida
  morC.userData.noOutline = true;
  for (const m of [morT, morC, junT, junC]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  bushM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const place = (
    inst: THREE.InstancedMesh,
    count: number,
    accept: (x: number, z: number, y: number) => boolean,
    scale: [number, number],
    crown?: THREE.InstancedMesh,
    tint?: [number, number, number],
  ) => {
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = (rnd() - 0.5) * WORLD_SIZE * 0.92, z = (rnd() - 0.5) * WORLD_SIZE * 0.92;
      const y = heightAt(x, z);
      if (!accept(x, z, y)) continue;
      const s = scale[0] + rnd() * (scale[1] - scale[0]);
      dummy.position.set(x, y - 0.25, z);
      dummy.rotation.set((rnd() - 0.5) * 0.1, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.1);
      dummy.scale.set(s * (0.92 + rnd() * 0.16), s * (0.9 + rnd() * 0.22), s * (0.92 + rnd() * 0.16));
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      if (crown) crown.setMatrixAt(placed, dummy.matrix);
      if (tint) {
        color.setHSL(tint[0] + (rnd() - 0.5) * 0.055, tint[1] + (rnd() - 0.5) * 0.1, tint[2] + (rnd() - 0.5) * 0.1);
        (crown ?? inst).setColorAt(placed, color);
      }
      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    if (crown) {
      crown.count = placed;
      crown.instanceMatrix.needsUpdate = true;
      if (crown.instanceColor) crown.instanceColor.needsUpdate = true;
    }
  };

  const nearStart = (x: number, z: number) => Math.hypot(x + 34, z - 436) < 7 || Math.hypot(x + 22, z - 440) < 5;
  const nearMirador = (x: number, z: number) => {
    if (Math.hypot(x - 100, z + 146) < 26) return true;
    const ax = 104, az = -150, bx = 62, bz = -232;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) < 14 + t * 30;
  };

  // Moriches 3D: cerca del agua y en la sabana húmeda
  place(
    morT,
    nMor,
    (x, z, y) => y > 1.2 && y < 30 && slopeAt(x, z) < 0.45 && distToRiver(x, z) < 72 && !nearStart(x, z) && !nearMirador(x, z),
    [0.85, 1.32],
    morC,
    [0.27, 0.54, 0.34],
  );
  // Selva de galería 3D y taludes
  place(
    junT,
    nJun,
    (x, z, y) => {
      if (y < 1.5 || slopeAt(x, z) > 0.8 || nearStart(x, z) || nearMirador(x, z)) return false;
      const mi = mesaInfo(x, z);
      if (mi.s < 1.0) return false;
      return (mi.s < 1.35 && y < 70) || distToRiver(x, z) < 46 || rnd() < 0.08;
    },
    [0.82, 1.48],
    junC,
    [0.31, 0.48, 0.27],
  );
  // Arbustos 3D (incluye cimas)
  place(bushM, nBush, (x, z, y) => y > 1 && slopeAt(x, z) < 0.9 && !nearStart(x, z), [0.6, 1.55], undefined, [0.24, 0.44, 0.29]);
  // Bromelias rojizas 3D (en cimas y bordes)
  place(bro, nBro, (x, z, y) => y > 60 || (Math.hypot(x - 100, z + 146) < 40 && slopeAt(x, z) < 0.6), [0.7, 1.48]);

  group.add(morT, morC, junT, junC, bushM, bro);
  return {
    group,
    update: (t, windX, windZ) => {
      uTime.value = t;
      uWind.value.set(windX, windZ);
    },
  };
}
